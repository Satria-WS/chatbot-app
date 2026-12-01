import "server-only";

import OpenAI from "openai";

export const DEEPSEEK_MODEL = "deepseek-chat";

let deepseekClient: OpenAI | null = null;

export function getDeepSeekClient(): OpenAI {
  if (deepseekClient) return deepseekClient;

  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    throw new Error("DEEPSEEK_API_KEY environment variable is not set.");
  }

  deepseekClient = new OpenAI({
    apiKey,
    baseURL: "https://api.deepseek.com",
  });

  return deepseekClient;
}
