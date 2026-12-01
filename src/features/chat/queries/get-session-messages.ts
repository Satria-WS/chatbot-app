import "server-only";

import { requireSession } from "@/lib/auth";
import { db } from "@/lib/db";
import type {
  ChatMessageItem,
  CitationItem,
} from "@/features/chat/types/chat.types";

export type SessionThreadData = {
  session: {
    id: string;
    title: string;
    documentIds: string[];
    createdAt: Date;
    updatedAt: Date;
  };
  messages: ChatMessageItem[];
};

export async function getSessionMessages(
  sessionId: string
): Promise<SessionThreadData | null> {
  const authSession = await requireSession();

  const chatSession = await db.chatSession.findFirst({
    where: {
      id: sessionId,
      userId: authSession.user.id,
    },
    select: {
      id: true,
      title: true,
      documentIds: true,
      createdAt: true,
      updatedAt: true,
      messages: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          role: true,
          content: true,
          citations: true,
          createdAt: true,
        },
      },
    },
  });

  if (!chatSession) return null;

  return {
    session: {
      id: chatSession.id,
      title: chatSession.title,
      documentIds: chatSession.documentIds,
      createdAt: chatSession.createdAt,
      updatedAt: chatSession.updatedAt,
    },
    messages: chatSession.messages.map((msg) => ({
      id: msg.id,
      role: msg.role === "assistant" ? "assistant" : "user",
      content: msg.content,
      citations: Array.isArray(msg.citations)
        ? (msg.citations as CitationItem[])
        : [],
      createdAt: msg.createdAt.toISOString(),
    })),
  };
}
