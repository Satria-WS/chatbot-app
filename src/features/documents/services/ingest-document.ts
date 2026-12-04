import "server-only";

import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";
import { embedDocuments, formatVectorLiteral } from "@/lib/embeddings";
import type { DocumentType } from "@/lib/generated/prisma/enums";
import { chunkSegments } from "@/features/documents/services/chunk-text";
import { parseCsvBuffer } from "@/features/documents/services/parse-csv";
import { parsePdfBuffer } from "@/features/documents/services/parse-pdf";

type IngestDocumentParams = {
  documentId: string;
  title: string;
  fileType: DocumentType;
  buffer: Buffer;
};

export async function ingestDocument({
  documentId,
  title,
  fileType,
  buffer,
}: IngestDocumentParams): Promise<{ totalChunks: number }> {
  try {
    const segments =
      fileType === "PDF"
        ? await parsePdfBuffer(buffer)
        : parseCsvBuffer(buffer);

    if (segments.length === 0) {
      throw new Error("No readable text content was found in this file.");
    }

    const chunks = chunkSegments(segments);
    if (chunks.length === 0) {
      throw new Error("Document produced zero indexable chunks.");
    }

    const embeddings = await embedDocuments(
      chunks.map((chunk) => chunk.content),
      title
    );

    if (embeddings.length !== chunks.length) {
      throw new Error("Embedding count did not match chunk count.");
    }

    await db.$transaction(async (tx) => {
      for (let i = 0; i < chunks.length; i += 1) {
        const chunk = chunks[i];
        const vectorLiteral = formatVectorLiteral(embeddings[i]);
        const metadataJson = JSON.stringify(chunk.metadata);
        const chunkId = randomUUID();

        await tx.$executeRaw`
          INSERT INTO document_chunk (id, "documentId", content, "chunkIndex", metadata, embedding, "createdAt")
          VALUES (
            ${chunkId},
            ${documentId},
            ${chunk.content},
            ${chunk.chunkIndex},
            ${metadataJson}::jsonb,
            ${vectorLiteral}::vector,
            NOW()
          )
        `;
      }

      await tx.document.update({
        where: { id: documentId },
        data: {
          status: "READY",
          totalChunks: chunks.length,
          errorMessage: null,
        },
      });
    }, { timeout: 30_000 });

    return { totalChunks: chunks.length };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Unexpected error during document ingestion.";

    await db.document
      .update({
        where: { id: documentId },
        data: {
          status: "FAILED",
          errorMessage: message.slice(0, 500),
        },
      })
      .catch(() => undefined);

    throw error;
  }
}
