"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileUp, SendHorizontal, Sparkles, Square } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { DocumentSelector } from "@/features/chat/components/document-selector";
import { MessageBubble } from "@/features/chat/components/message-bubble";
import { useRagStream } from "@/features/chat/hooks/use-rag-stream";
import type {
  ChatDocumentOption,
  ChatMessageItem,
} from "@/features/chat/types/chat.types";

type ChatInterfaceProps = {
  sessionId: string;
  sessionTitle: string;
  initialMessages: ChatMessageItem[];
  initialDocumentIds: string[];
  availableDocuments: ChatDocumentOption[];
};

const STARTER_PROMPTS = [
  "Summarize the main procedures or policies in these documents.",
  "Which products or items are listed, and what are their key details?",
  "What compliance or escalation steps are mentioned?",
];

export function ChatInterface({
  sessionId,
  sessionTitle,
  initialMessages,
  initialDocumentIds,
  availableDocuments,
}: ChatInterfaceProps) {
  const router = useRouter();
  const [prompt, setPrompt] = useState("");
  const [selectedDocIds, setSelectedDocIds] =
    useState<string[]>(initialDocumentIds);
  const bottomRef = useRef<HTMLDivElement>(null);

  const { messages, isStreaming, sendMessage, stopStreaming } = useRagStream({
    sessionId,
    initialMessages,
    onCompleted: () => router.refresh(),
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isStreaming]);

  const handleSubmit = (event?: React.FormEvent) => {
    event?.preventDefault();
    if (!prompt.trim() || isStreaming) return;
    const nextPrompt = prompt;
    setPrompt("");
    void sendMessage(nextPrompt, selectedDocIds);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-background">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <h1 className="truncate text-base font-semibold text-foreground">
            {sessionTitle}
          </h1>
          <p className="text-xs text-muted-foreground">
            Grounded answers with verified page and row citations
          </p>
        </div>

        <div className="flex items-center gap-2">
          <DocumentSelector
            sessionId={sessionId}
            documents={availableDocuments}
            selectedIds={selectedDocIds}
            onChange={setSelectedDocIds}
          />
          {availableDocuments.length === 0 ? (
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href="/documents" />}
            >
              <FileUp className="mr-1.5 h-3.5 w-3.5" />
              Upload Docs
            </Button>
          ) : null}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
        <div className="mx-auto flex max-w-3xl flex-col gap-6">
          {messages.length === 0 ? (
            <div className="space-y-4 py-8">
              <EmptyState
                icon={Sparkles}
                title="Ask anything about your documents"
                description={
                  availableDocuments.length > 0
                    ? "DocuMind retrieves the most relevant excerpts using pgvector cosine similarity and streams cited answers via DeepSeek."
                    : "Your knowledge base has no ready documents yet. Upload a PDF or CSV first to get grounded answers."
                }
                action={
                  availableDocuments.length === 0 ? (
                    <Button
                      nativeButton={false}
                      render={<Link href="/documents" />}
                    >
                      <FileUp className="mr-2 h-4 w-4" />
                      Go to Knowledge Base
                    </Button>
                  ) : undefined
                }
              />

              {availableDocuments.length > 0 ? (
                <div className="grid gap-2 sm:grid-cols-3">
                  {STARTER_PROMPTS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => void sendMessage(suggestion, selectedDocIds)}
                      className="rounded-xl border bg-muted/20 p-3 text-left text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:bg-muted/50 hover:text-foreground"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ) : (
            messages.map((message, index) => (
              <MessageBubble
                key={message.id}
                message={message}
                isStreaming={
                  isStreaming &&
                  index === messages.length - 1 &&
                  message.role === "assistant"
                }
              />
            ))
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      <div className="border-t bg-background/95 p-4 backdrop-blur-sm sm:px-6">
        <form
          onSubmit={handleSubmit}
          className="mx-auto flex max-w-3xl items-end gap-2 rounded-xl border bg-background p-2 shadow-xs focus-within:ring-2 focus-within:ring-ring/40"
        >
          <textarea
            rows={1}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              availableDocuments.length > 0
                ? "Ask a question about your uploaded PDFs or CSVs... (Enter to send)"
                : "Upload a PDF or CSV in Knowledge Base first..."
            }
            disabled={isStreaming}
            className="max-h-40 min-h-[40px] flex-1 resize-none bg-transparent px-2 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none disabled:opacity-50"
          />

          {isStreaming ? (
            <Button
              type="button"
              variant="destructive"
              size="icon"
              onClick={stopStreaming}
              aria-label="Stop generating"
            >
              <Square className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              type="submit"
              size="icon"
              disabled={!prompt.trim()}
              aria-label="Send message"
            >
              <SendHorizontal className="h-4 w-4" />
            </Button>
          )}
        </form>
      </div>
    </div>
  );
}
