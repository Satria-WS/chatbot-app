"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileUp, Loader2, MessageSquarePlus } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { createSessionAction } from "@/features/chat/actions/create-session";

type StartChatCardProps = {
  readyDocumentCount: number;
};

export function StartChatCard({ readyDocumentCount }: StartChatCardProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleCreate = () => {
    startTransition(async () => {
      const result = await createSessionAction({});
      if (!result.success || !result.data) {
        toast.error(result.message);
        return;
      }
      router.push(`/chat/${result.data.id}`);
      router.refresh();
    });
  };

  return (
    <EmptyState
      icon={MessageSquarePlus}
      title="Start your first RAG conversation"
      description={
        readyDocumentCount > 0
          ? `You have ${readyDocumentCount} indexed document(s) ready. Create a chat session to ask questions with verifiable source citations.`
          : "Upload a PDF or CSV in Knowledge Base or start a conversation right away."
      }
      action={
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button type="button" onClick={handleCreate} disabled={isPending}>
            {isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Creating session...
              </>
            ) : (
              <>
                <MessageSquarePlus className="mr-2 h-4 w-4" />
                New Conversation
              </>
            )}
          </Button>
          {readyDocumentCount === 0 ? (
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href="/documents" />}
            >
              <FileUp className="mr-2 h-4 w-4" />
              Upload Documents
            </Button>
          ) : null}
        </div>
      }
    />
  );
}
