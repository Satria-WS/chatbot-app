import { z } from "zod";

export const createSessionSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .optional(),
  documentIds: z.array(z.string().trim().min(1)).optional(),
});

export const deleteSessionSchema = z.object({
  sessionId: z.string().trim().min(1, "Session ID is required."),
});

export const updateSessionDocumentsSchema = z.object({
  sessionId: z.string().trim().min(1, "Session ID is required."),
  documentIds: z.array(z.string().trim().min(1)),
});

export const saveMessageSchema = z.object({
  sessionId: z.string().trim().min(1, "Session ID is required."),
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1, "Message content cannot be empty."),
});

export const streamChatSchema = z.object({
  sessionId: z.string().trim().min(1, "Session ID is required."),
  prompt: z
    .string()
    .trim()
    .min(1, "Please enter a question.")
    .max(4000, "Question must be 4000 characters or fewer."),
  documentIds: z.array(z.string().trim().min(1)).optional(),
});
