"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, MessageSquare, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ConfirmModal } from "@/components/shared/confirm-modal";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { createSessionAction } from "@/features/chat/actions/create-session";
import { deleteSessionAction } from "@/features/chat/actions/delete-session";
import type { ChatSessionSummary } from "@/features/chat/types/chat.types";
import { cn, formatDate } from "@/lib/utils";

type ChatSidebarProps = {
  sessions: ChatSessionSummary[];
  activeSessionId?: string;
};

export function ChatSidebar({ sessions, activeSessionId }: ChatSidebarProps) {
  const router = useRouter();
  const [isCreating, startCreate] = useTransition();
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ChatSessionSummary | null>(
    null
  );

  const handleNewChat = () => {
    startCreate(async () => {
      const result = await createSessionAction({});
      if (!result.success || !result.data) {
        toast.error(result.message);
        return;
      }
      router.push(`/chat/${result.data.id}`);
      router.refresh();
    });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || isDeleting) return;
    const targetId = deleteTarget.id;

    setIsDeleting(true);
    try {
      const result = await deleteSessionAction({ sessionId: targetId });
      if (!result.success) {
        toast.error(result.message);
        return;
      }

      toast.success(result.message);
      setDeleteTarget(null);
      if (targetId === activeSessionId) {
        router.push("/chat");
      }
      router.refresh();
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <aside className="flex h-full w-full flex-col border-b bg-muted/20 md:w-72 md:shrink-0 md:border-r md:border-b-0">
        <div className="flex items-center justify-between border-b p-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Conversations
          </span>
          <Button
            type="button"
            size="sm"
            onClick={handleNewChat}
            disabled={isCreating}
          >
            {isCreating ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <Plus className="mr-1.5 h-3.5 w-3.5" />
            )}
            New Chat
          </Button>
        </div>

        <ScrollArea className="max-h-48 flex-1 md:max-h-none">
          <div className="space-y-1 p-2">
            {sessions.length === 0 ? (
              <p className="px-2 py-6 text-center text-xs text-muted-foreground">
                No conversations yet. Start a new chat!
              </p>
            ) : (
              sessions.map((item) => {
                const isActive = item.id === activeSessionId;
                return (
                  <div
                    key={item.id}
                    className={cn(
                      "group flex items-center justify-between gap-1 rounded-lg px-2.5 py-2 text-sm transition-colors",
                      isActive
                        ? "bg-primary/10 text-primary font-medium"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <Link
                      href={`/chat/${item.id}`}
                      className="flex min-w-0 flex-1 items-center gap-2"
                    >
                      <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium">
                          {item.title}
                        </p>
                        <p className="text-[10px] opacity-75">
                          {formatDate(item.updatedAt)} • {item.messageCount} msgs
                        </p>
                      </div>
                    </Link>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => setDeleteTarget(item)}
                      aria-label={`Delete ${item.title}`}
                      className="opacity-70 hover:text-destructive md:opacity-0 md:group-hover:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                );
              })
            )}
          </div>
        </ScrollArea>
      </aside>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete conversation?"
        description={`This will permanently delete "${deleteTarget?.title ?? ""}" and all of its messages.`}
        confirmLabel="Delete chat"
        isPending={isDeleting}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}
