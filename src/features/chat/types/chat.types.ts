export type CitationItem = {
  sourceIndex: number;
  chunkId: string;
  documentId: string;
  documentTitle: string;
  fileName: string;
  location: string;
  snippet: string;
  similarity: number;
};

export type SimilarChunkResult = {
  chunkId: string;
  documentId: string;
  documentTitle: string;
  fileName: string;
  fileType: "PDF" | "CSV";
  content: string;
  location: string;
  similarity: number;
};

export type ChatSessionSummary = {
  id: string;
  title: string;
  documentIds: string[];
  createdAt: Date;
  updatedAt: Date;
  messageCount: number;
};

export type ChatMessageItem = {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations: CitationItem[];
  createdAt: string;
};

export type ChatDocumentOption = {
  id: string;
  title: string;
  fileName: string;
  fileType: "PDF" | "CSV";
  totalChunks: number;
};
