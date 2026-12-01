import { z } from "zod";

export const MAX_DOCUMENT_SIZE_BYTES = 10 * 1024 * 1024; // 10MB

export const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "text/csv",
  "application/csv",
  "application/vnd.ms-excel",
  "text/plain",
]);

export const documentIdSchema = z.object({
  documentId: z.string().trim().min(1, "Document ID is required."),
});

export const uploadTitleSchema = z
  .string()
  .trim()
  .min(1, "Title is required.")
  .max(160, "Title must be 160 characters or fewer.");

export function resolveDocumentType(
  fileName: string,
  mimeType: string
): "PDF" | "CSV" | null {
  const lowerName = fileName.toLowerCase();
  if (mimeType === "application/pdf" || lowerName.endsWith(".pdf")) {
    return "PDF";
  }
  if (
    lowerName.endsWith(".csv") &&
    (mimeType === "" || ALLOWED_MIME_TYPES.has(mimeType))
  ) {
    return "CSV";
  }
  return null;
}
