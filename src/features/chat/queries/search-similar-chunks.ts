import "server-only";

import { Prisma } from "@/lib/generated/prisma/client";
import { db } from "@/lib/db";
import { embedQuery, formatVectorLiteral } from "@/lib/embeddings";
import type { SimilarChunkResult } from "@/features/chat/types/chat.types";

const DEFAULT_TOP_K = 5;
const DEFAULT_MIN_SIMILARITY = 0.45;

type RawChunkRow = {
  chunkId: string;
  documentId: string;
  documentTitle: string;
  fileName: string;
  fileType: "PDF" | "CSV";
  content: string;
  metadata: { pageNumber?: number; rowRange?: string; section?: string } | null;
  similarity: number;
};

function formatLocation(
  fileType: "PDF" | "CSV",
  metadata: RawChunkRow["metadata"]
): string {
  if (metadata?.pageNumber != null) {
    return `Page ${metadata.pageNumber}`;
  }
  if (metadata?.rowRange) {
    return metadata.rowRange;
  }
  if (metadata?.section) {
    return metadata.section;
  }
  return fileType === "PDF" ? "Document text" : "CSV rows";
}

export async function searchSimilarChunks(params: {
  userId: string;
  query: string;
  documentIds?: string[];
  topK?: number;
  minSimilarity?: number;
}): Promise<SimilarChunkResult[]> {
  const {
    userId,
    query,
    documentIds,
    topK = DEFAULT_TOP_K,
    minSimilarity = DEFAULT_MIN_SIMILARITY,
  } = params;

  const queryEmbedding = await embedQuery(query);
  const vectorLiteral = formatVectorLiteral(queryEmbedding);

  const hasFilter = Array.isArray(documentIds) && documentIds.length > 0;
  const documentFilterSql = hasFilter
    ? Prisma.sql`AND d.id = ANY(${documentIds})`
    : Prisma.empty;

  const rows = await db.$queryRaw<RawChunkRow[]>`
    SELECT
      dc.id AS "chunkId",
      d.id AS "documentId",
      d.title AS "documentTitle",
      d."fileName" AS "fileName",
      d."fileType" AS "fileType",
      dc.content AS "content",
      dc.metadata AS "metadata",
      (1 - (dc.embedding <=> ${vectorLiteral}::vector))::float8 AS "similarity"
    FROM document_chunk dc
    INNER JOIN document d ON d.id = dc."documentId"
    WHERE d."userId" = ${userId}
      AND d.status = 'READY'
      ${documentFilterSql}
      AND (1 - (dc.embedding <=> ${vectorLiteral}::vector)) >= ${minSimilarity}
    ORDER BY dc.embedding <=> ${vectorLiteral}::vector ASC
    LIMIT ${topK}
  `;

  return rows.map((row) => ({
    chunkId: row.chunkId,
    documentId: row.documentId,
    documentTitle: row.documentTitle,
    fileName: row.fileName,
    fileType: row.fileType,
    content: row.content,
    location: formatLocation(row.fileType, row.metadata),
    similarity: Number(row.similarity.toFixed(4)),
  }));
}
