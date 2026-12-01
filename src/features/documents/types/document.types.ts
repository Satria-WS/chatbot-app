import type { DocumentStatus, DocumentType } from "@/lib/generated/prisma/enums";

export type DocumentChunkMetadata = {
  pageNumber?: number;
  rowRange?: string;
  section?: string;
};

export type ParsedSegment = {
  content: string;
  metadata: DocumentChunkMetadata;
};

export type DocumentChunkDraft = {
  content: string;
  chunkIndex: number;
  metadata: DocumentChunkMetadata;
};

export type DocumentSummary = {
  id: string;
  title: string;
  fileName: string;
  fileType: DocumentType;
  fileSize: number;
  status: DocumentStatus;
  totalChunks: number;
  errorMessage: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type DocumentSampleChunk = {
  id: string;
  chunkIndex: number;
  content: string;
  metadata: DocumentChunkMetadata;
};

export type DocumentDetail = DocumentSummary & {
  sampleChunks: DocumentSampleChunk[];
};
