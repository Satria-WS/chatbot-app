-- Run this in your PostgreSQL / Neon SQL console before or after `npx prisma db push`:
-- 1. Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- 2. Create HNSW cosine similarity index on document_chunk.embedding
CREATE INDEX IF NOT EXISTS document_chunk_embedding_hnsw_idx
  ON document_chunk
  USING hnsw (embedding vector_cosine_ops);
