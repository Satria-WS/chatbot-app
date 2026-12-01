"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getServerSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { documentIdSchema } from "@/features/documents/schemas/document-schema";
import type { ActionResponse } from "@/types/action-response";

export async function deleteDocumentAction(
  input: unknown
): Promise<ActionResponse<{ id: string }>> {
  const session = await getServerSession();
  if (!session) {
    return {
      success: false,
      message: "You must be signed in to delete documents.",
    };
  }

  const parsed = documentIdSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: "Invalid document identifier.",
      errors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const existing = await db.document.findFirst({
    where: {
      id: parsed.data.documentId,
      userId: session.user.id,
    },
    select: { id: true },
  });

  if (!existing) {
    return {
      success: false,
      message: "Document not found or you do not have permission to delete it.",
    };
  }

  await db.document.delete({
    where: { id: existing.id },
  });

  revalidatePath("/documents");
  revalidatePath("/chat");

  return {
    success: true,
    message: "Document and its vector index were deleted.",
    data: { id: existing.id },
  };
}
