import "server-only";

import {
  GoogleGenerativeAI,
  TaskType,
  type EmbedContentRequest,
} from "@google/generative-ai";

export const EMBEDDING_DIMENSIONS = 768;
const DEFAULT_EMBEDDING_MODEL = "gemini-embedding-001";
const EMBEDDING_BATCH_SIZE = 50;

type DimensionEmbedRequest = EmbedContentRequest & {
  outputDimensionality?: number;
};

let genAIClient: GoogleGenerativeAI | null = null;

function getGenAIClient(): GoogleGenerativeAI {
  if (genAIClient) return genAIClient;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is not set.");
  }

  genAIClient = new GoogleGenerativeAI(apiKey);
  return genAIClient;
}

function getEmbeddingModel() {
  const modelName = process.env.GEMINI_EMBEDDING_MODEL || DEFAULT_EMBEDDING_MODEL;
  return getGenAIClient().getGenerativeModel({ model: modelName });
}

function normalizeEmbedding(values: number[]): number[] {
  if (values.length === EMBEDDING_DIMENSIONS) {
    return values;
  }
  if (values.length > EMBEDDING_DIMENSIONS) {
    // Truncate and L2-normalize if a newer model returns >768 dimensions.
    const sliced = values.slice(0, EMBEDDING_DIMENSIONS);
    const norm = Math.sqrt(sliced.reduce((sum, v) => sum + v * v, 0)) || 1;
    return sliced.map((v) => v / norm);
  }
  throw new Error(
    `Unexpected embedding dimension ${values.length}; expected at least ${EMBEDDING_DIMENSIONS}.`
  );
}

export function formatVectorLiteral(embedding: number[]): string {
  return `[${embedding.join(",")}]`;
}

export async function embedQuery(text: string): Promise<number[]> {
  const model = getEmbeddingModel();
  const request: DimensionEmbedRequest = {
    content: { role: "user", parts: [{ text }] },
    taskType: TaskType.RETRIEVAL_QUERY,
    outputDimensionality: EMBEDDING_DIMENSIONS,
  };
  const result = await model.embedContent(request);

  return normalizeEmbedding(result.embedding.values);
}

export async function embedDocuments(
  texts: string[],
  title?: string
): Promise<number[][]> {
  if (texts.length === 0) return [];

  const model = getEmbeddingModel();
  const allEmbeddings: number[][] = [];

  for (let i = 0; i < texts.length; i += EMBEDDING_BATCH_SIZE) {
    const batch = texts.slice(i, i + EMBEDDING_BATCH_SIZE);
    const requests: DimensionEmbedRequest[] = batch.map((text) => ({
      content: { role: "user", parts: [{ text }] },
      taskType: TaskType.RETRIEVAL_DOCUMENT,
      outputDimensionality: EMBEDDING_DIMENSIONS,
      ...(title ? { title } : {}),
    }));
    const response = await model.batchEmbedContents({ requests });

    for (const item of response.embeddings) {
      allEmbeddings.push(normalizeEmbedding(item.values));
    }
  }

  return allEmbeddings;
}
