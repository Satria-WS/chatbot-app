import type {
  DocumentChunkDraft,
  ParsedSegment,
} from "@/features/documents/types/document.types";

const DEFAULT_CHUNK_SIZE = 800;
const DEFAULT_CHUNK_OVERLAP = 150;
const SEPARATORS = ["\n\n", "\n", ". ", " ", ""];

function splitRecursive(text: string, chunkSize: number, separatorIndex = 0): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  if (trimmed.length <= chunkSize) return [trimmed];

  const separator = SEPARATORS[separatorIndex] ?? "";
  if (separator === "") {
    const slices: string[] = [];
    for (let i = 0; i < trimmed.length; i += chunkSize) {
      slices.push(trimmed.slice(i, i + chunkSize));
    }
    return slices;
  }

  const parts = trimmed.split(separator).filter((p) => p.trim().length > 0);
  if (parts.length <= 1) {
    return splitRecursive(trimmed, chunkSize, separatorIndex + 1);
  }

  const merged: string[] = [];
  let current = "";

  for (const part of parts) {
    const candidate = current ? `${current}${separator}${part}` : part;
    if (candidate.length <= chunkSize) {
      current = candidate;
      continue;
    }

    if (current) {
      merged.push(current.trim());
      current = "";
    }

    if (part.length > chunkSize) {
      merged.push(...splitRecursive(part, chunkSize, separatorIndex + 1));
    } else {
      current = part;
    }
  }

  if (current) {
    merged.push(current.trim());
  }

  return merged;
}

function applyOverlap(chunks: string[], overlap: number, maxSize: number): string[] {
  if (chunks.length <= 1 || overlap <= 0) return chunks;

  const result: string[] = [chunks[0]];
  for (let i = 1; i < chunks.length; i += 1) {
    const prev = chunks[i - 1];
    const curr = chunks[i];
    const tail = prev.slice(Math.max(0, prev.length - overlap)).trim();

    if (!tail || curr.startsWith(tail)) {
      result.push(curr);
      continue;
    }

    const combined = `${tail} ${curr}`.trim();
    result.push(
      combined.length <= maxSize + overlap ? combined : curr
    );
  }

  return result;
}

export function chunkSegments(
  segments: ParsedSegment[],
  options?: { chunkSize?: number; chunkOverlap?: number }
): DocumentChunkDraft[] {
  const chunkSize = options?.chunkSize ?? DEFAULT_CHUNK_SIZE;
  const chunkOverlap = options?.chunkOverlap ?? DEFAULT_CHUNK_OVERLAP;

  const drafts: DocumentChunkDraft[] = [];
  let chunkIndex = 0;

  for (const segment of segments) {
    const baseChunks = splitRecursive(segment.content, chunkSize);
    const overlapped = applyOverlap(baseChunks, chunkOverlap, chunkSize);

    for (const content of overlapped) {
      if (!content.trim()) continue;
      drafts.push({
        content: content.trim(),
        chunkIndex,
        metadata: segment.metadata,
      });
      chunkIndex += 1;
    }
  }

  return drafts;
}
