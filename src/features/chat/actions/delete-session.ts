"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getServerSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { deleteSessionSchema } from "@/features/chat/schemas/chat-schema";
import type { ActionResponse } from "@/types/action-response";

export async function deleteSessionAction(
  input: unknown
): Promise<ActionResponse<{ id: string }>> {
  const session = await getServerSession();
  if (!session) {
    return {
      success: false,
      message: "You must be signed in to delete chat sessions.",
    };
  }

  const parsed = deleteSessionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: "Invalid chat session ID.",
      errors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const existing = await db.chatSession.findFirst({
    where: {
      id: parsed.data.sessionId,
      userId: session.user.id,
    },
    select: { id: true },
  });

  if (!existing) {
    return {
      success: false,
      message: "Chat session not found.",
    };
  }

  await db.chatSession.delete({
    where: { id: existing.id },
  });

  revalidatePath("/chat");

  return {
    success: true,
    message: "Chat session deleted.",
    data: { id: existing.id },
  };
}
