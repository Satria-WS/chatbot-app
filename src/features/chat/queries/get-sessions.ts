import "server-only";

import { requireSession } from "@/lib/auth";
import { db } from "@/lib/db";
import type { ChatSessionSummary } from "@/features/chat/types/chat.types";

export async function getSessions(): Promise<ChatSessionSummary[]> {
  const session = await requireSession();

  const rows = await db.chatSession.findMany({
    where: { userId: session.user.id },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      documentIds: true,
      createdAt: true,
      updatedAt: true,
      _count: {
        select: { messages: true },
      },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    documentIds: row.documentIds,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    messageCount: row._count.messages,
  }));
}
