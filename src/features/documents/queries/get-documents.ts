import "server-only";

import { requireSession } from "@/lib/auth";
import { db } from "@/lib/db";
import type { DocumentSummary } from "@/features/documents/types/document.types";

export async function getDocuments(): Promise<DocumentSummary[]> {
  const session = await requireSession();

  return db.document.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      fileName: true,
      fileType: true,
      fileSize: true,
      status: true,
      totalChunks: true,
      errorMessage: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}
