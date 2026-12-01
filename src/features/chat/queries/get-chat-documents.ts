import "server-only";

import { requireSession } from "@/lib/auth";
import { db } from "@/lib/db";
import type { ChatDocumentOption } from "@/features/chat/types/chat.types";

export async function getChatDocuments(): Promise<ChatDocumentOption[]> {
  const session = await requireSession();

  return db.document.findMany({
    where: {
      userId: session.user.id,
      status: "READY",
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      fileName: true,
      fileType: true,
      totalChunks: true,
    },
  });
}
