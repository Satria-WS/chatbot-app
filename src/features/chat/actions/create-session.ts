"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getServerSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { createSessionSchema } from "@/features/chat/schemas/chat-schema";
import type { ActionResponse } from "@/types/action-response";

export async function createSessionAction(
  input: unknown = {}
): Promise<ActionResponse<{ id: string }>> {
  const session = await getServerSession();
  if (!session) {
    return {
      success: false,
      message: "You must be signed in to start a chat.",
    };
  }

  const parsed = createSessionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: "Invalid chat session parameters.",
      errors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  let scopedDocumentIds: string[] = [];
  if (parsed.data.documentIds && parsed.data.documentIds.length > 0) {
    const ownedDocs = await db.document.findMany({
      where: {
        id: { in: parsed.data.documentIds },
        userId: session.user.id,
        status: "READY",
      },
      select: { id: true },
    });
    scopedDocumentIds = ownedDocs.map((d) => d.id);
  }

  const chatSession = await db.chatSession.create({
    data: {
      userId: session.user.id,
      title: parsed.data.title || "New Conversation",
      documentIds: scopedDocumentIds,
    },
    select: { id: true },
  });

  revalidatePath("/chat");

  return {
    success: true,
    message: "Chat session created.",
    data: { id: chatSession.id },
  };
}
