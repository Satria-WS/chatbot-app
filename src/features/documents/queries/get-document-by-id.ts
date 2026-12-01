import "server-only";

import { requireSession } from "@/lib/auth";
import { db } from "@/lib/db";
import type {
  DocumentChunkMetadata,
  DocumentDetail,
} from "@/features/documents/types/document.types";

export async function getDocumentById(
  documentId: string
): Promise<DocumentDetail | null> {
  const session = await requireSession();

  const document = await db.document.findFirst({
    where: {
      id: documentId,
      userId: session.user.id,
    },
    select: {
      id: true,
      title: true,
      fileName: true,
      fileType: true,
      fileSize: true,
      status: true,
      totalChunks: true,
      errorMessage: true,
      createdAt: true,
      updatedAt: true,
      chunks: {
        orderBy: { chunkIndex: "asc" },
        take: 5,
        select: {
          id: true,
          chunkIndex: true,
          content: true,
          metadata: true,
        },
      },
    },
  });

  if (!document) return null;

  return {
    id: document.id,
    title: document.title,
    fileName: document.fileName,
    fileType: document.fileType,
    fileSize: document.fileSize,
    status: document.status,
    totalChunks: document.totalChunks,
    errorMessage: document.errorMessage,
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
    sampleChunks: document.chunks.map((chunk) => ({
      id: chunk.id,
      chunkIndex: chunk.chunkIndex,
      content: chunk.content,
      metadata: (chunk.metadata as DocumentChunkMetadata) ?? {},
    })),
  };
}
