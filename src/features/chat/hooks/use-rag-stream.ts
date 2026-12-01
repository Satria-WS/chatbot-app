"use client";

import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import type {
  ChatMessageItem,
  CitationItem,
} from "@/features/chat/types/chat.types";

type UseRagStreamOptions = {
  sessionId: string;
  initialMessages: ChatMessageItem[];
  onCompleted?: () => void;
};

type SseFrame = {
  event: string;
  data: string;
};

function parseSseFrames(rawBuffer: string): {
  frames: SseFrame[];
  remainder: string;
} {
  const parts = rawBuffer.split("\n\n");
  const remainder = parts.pop() ?? "";
  const frames: SseFrame[] = [];

  for (const part of parts) {
    const lines = part.split("\n");
    let event = "message";
    const dataLines: string[] = [];

    for (const line of lines) {
      if (line.startsWith("event:")) {
        event = line.slice(6).trim();
      } else if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trim());
      }
    }

    if (dataLines.length > 0) {
      frames.push({ event, data: dataLines.join("\n") });
    }
  }

  return { frames, remainder };
}

export function useRagStream({
  sessionId,
  initialMessages,
  onCompleted,
}: UseRagStreamOptions) {
  const [messages, setMessages] = useState<ChatMessageItem[]>(initialMessages);
  const [isStreaming, setIsStreaming] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const stopStreaming = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsStreaming(false);
  }, []);

  const sendMessage = useCallback(
    async (prompt: string, documentIds?: string[]) => {
      const trimmed = prompt.trim();
      if (!trimmed || isStreaming) return;

      const userMsgId = `temp-user-${Date.now()}`;
      const assistantMsgId = `temp-assistant-${Date.now()}`;
      const nowIso = new Date().toISOString();

      setMessages((prev) => [
        ...prev,
        {
          id: userMsgId,
          role: "user",
          content: trimmed,
          citations: [],
          createdAt: nowIso,
        },
        {
          id: assistantMsgId,
          role: "assistant",
          content: "",
          citations: [],
          createdAt: nowIso,
        },
      ]);

      setIsStreaming(true);
      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const response = await fetch("/api/chat/stream", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId,
            prompt: trimmed,
            documentIds,
          }),
          signal: controller.signal,
        });

        if (!response.ok || !response.body) {
          let errorMessage = "Failed to stream response.";
          try {
            const payload = (await response.json()) as { message?: string };
            if (payload.message) errorMessage = payload.message;
          } catch {
            // ignore non-JSON error
          }
          throw new Error(errorMessage);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const { frames, remainder } = parseSseFrames(buffer);
          buffer = remainder;

          for (const frame of frames) {
            const parsed = JSON.parse(frame.data) as {
              delta?: string;
              citations?: CitationItem[];
              messageId?: string;
              message?: string;
            };

            if (frame.event === "token" && parsed.delta) {
              setMessages((prev) =>
                prev.map((msg) =>
                  msg.id === assistantMsgId
                    ? { ...msg, content: msg.content + parsed.delta }
                    : msg
                )
              );
            } else if (frame.event === "citations" && parsed.citations) {
              setMessages((prev) =>
                prev.map((msg) =>
                  msg.id === assistantMsgId
                    ? { ...msg, citations: parsed.citations ?? [] }
                    : msg
                )
              );
            } else if (frame.event === "done") {
              if (parsed.messageId) {
                setMessages((prev) =>
                  prev.map((msg) =>
                    msg.id === assistantMsgId
                      ? { ...msg, id: parsed.messageId! }
                      : msg
                  )
                );
              }
              onCompleted?.();
            } else if (frame.event === "error") {
              throw new Error(parsed.message || "Streaming failed.");
            }
          }
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        const message =
          error instanceof Error ? error.message : "Failed to send message.";
        toast.error(message);

        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMsgId && !msg.content
              ? {
                  ...msg,
                  content: `Error: ${message}`,
                }
              : msg
          )
        );
      } finally {
        abortControllerRef.current = null;
        setIsStreaming(false);
      }
    },
    [isStreaming, onCompleted, sessionId]
  );

  return {
    messages,
    isStreaming,
    sendMessage,
    stopStreaming,
  };
}
