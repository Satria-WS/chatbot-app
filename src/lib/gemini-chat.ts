import "server-only";

import OpenAI from "openai";

/**
 * Chat generation runs on Google Gemini through its OpenAI-compatible endpoint,
 * so the streaming code can stay provider-agnostic.
 */
const GEMINI_OPENAI_BASE_URL =
  "https://generativelanguage.googleapis.com/v1beta/openai/";

export const CHAT_MODEL =
  process.env.GEMINI_CHAT_MODEL?.trim() || "gemini-3.5-flash-lite";

let chatClient: OpenAI | null = null;

export function getChatClient(): OpenAI {
  if (chatClient) return chatClient;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is not set.");
  }

  chatClient = new OpenAI({
    apiKey,
    baseURL: GEMINI_OPENAI_BASE_URL,
  });

  return chatClient;
}
