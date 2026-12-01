import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ChatInterface } from "@/features/chat/components/chat-interface";
import { ChatSidebar } from "@/features/chat/components/chat-sidebar";
import { getChatDocuments } from "@/features/chat/queries/get-chat-documents";
import { getSessionMessages } from "@/features/chat/queries/get-session-messages";
import { getSessions } from "@/features/chat/queries/get-sessions";

async function ChatSessionWorkspace({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;

  const [sessions, thread, documents] = await Promise.all([
    getSessions(),
    getSessionMessages(sessionId),
    getChatDocuments(),
  ]);

  if (!thread) {
    notFound();
  }

  return (
    <div className="flex h-[calc(100vh-3.5rem)] min-h-0 flex-col md:flex-row">
      <ChatSidebar sessions={sessions} activeSessionId={thread.session.id} />
      <ChatInterface
        sessionId={thread.session.id}
        sessionTitle={thread.session.title}
        initialMessages={thread.messages}
        initialDocumentIds={thread.session.documentIds}
        availableDocuments={documents}
      />
    </div>
  );
}

export default function ChatSessionPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex h-[calc(100vh-3.5rem)] flex-col md:flex-row">
          <div className="h-44 border-b bg-muted/20 md:h-auto md:w-72 md:border-r md:border-b-0 animate-pulse" />
          <div className="flex flex-1 items-center justify-center p-8">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        </div>
      }
    >
      <ChatSessionWorkspace params={params} />
    </Suspense>
  );
}
