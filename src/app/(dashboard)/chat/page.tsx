import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ChatSidebar } from "@/features/chat/components/chat-sidebar";
import { StartChatCard } from "@/features/chat/components/start-chat-card";
import { getChatDocuments } from "@/features/chat/queries/get-chat-documents";
import { getSessions } from "@/features/chat/queries/get-sessions";

async function ChatIndexContent() {
  const [sessions, documents] = await Promise.all([
    getSessions(),
    getChatDocuments(),
  ]);

  if (sessions.length > 0) {
    redirect(`/chat/${sessions[0].id}`);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col md:flex-row">
      <ChatSidebar sessions={sessions} />
      <main className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-xl">
          <StartChatCard readyDocumentCount={documents.length} />
        </div>
      </main>
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 items-center justify-center p-8">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      }
    >
      <ChatIndexContent />
    </Suspense>
  );
}
