"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getServerSession } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  saveMessageSchema,
  updateSessionDocumentsSchema,
} from "@/features/chat/schemas/chat-schema";
import type { ActionResponse } from "@/types/action-response";

export async function saveMessageAction(
  input: unknown
): Promise<ActionResponse<{ id: string }>> {
  const session = await getServerSession();
  if (!session) {
    return {
      success: false,
      message: "Unauthorized.",
    };
  }

  const parsed = saveMessageSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: "Invalid message payload.",
      errors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const chatSession = await db.chatSession.findFirst({
    where: {
      id: parsed.data.sessionId,
      userId: session.user.id,
    },
    select: { id: true },
  });

  if (!chatSession) {
    return {
      success: false,
      message: "Chat session not found.",
    };
  }

  const message = await db.chatMessage.create({
    data: {
      sessionId: chatSession.id,
      role: parsed.data.role,
      content: parsed.data.content,
    },
    select: { id: true },
  });

  revalidatePath(`/chat/${chatSession.id}`);

  return {
    success: true,
    message: "Message saved.",
    data: { id: message.id },
  };
}

export async function updateSessionDocumentsAction(
  input: unknown
): Promise<ActionResponse<{ documentIds: string[] }>> {
  const session = await getServerSession();
  if (!session) {
    return {
      success: false,
      message: "Unauthorized.",
    };
  }

  const parsed = updateSessionDocumentsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: "Invalid document scope.",
      errors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const chatSession = await db.chatSession.findFirst({
    where: {
      id: parsed.data.sessionId,
      userId: session.user.id,
    },
    select: { id: true },
  });

  if (!chatSession) {
    return {
      success: false,
      message: "Chat session not found.",
    };
  }

  let verifiedIds: string[] = [];
  if (parsed.data.documentIds.length > 0) {
    const ownedDocs = await db.document.findMany({
      where: {
        id: { in: parsed.data.documentIds },
        userId: session.user.id,
        status: "READY",
      },
      select: { id: true },
    });
    verifiedIds = ownedDocs.map((doc) => doc.id);
  }

  await db.chatSession.update({
    where: { id: chatSession.id },
    data: { documentIds: verifiedIds },
  });

  revalidatePath(`/chat/${chatSession.id}`);

  return {
    success: true,
    message:
      verifiedIds.length > 0
        ? `Scoped chat to ${verifiedIds.length} document(s).`
        : "Chat scoped to all ready documents.",
    data: { documentIds: verifiedIds },
  };
}
