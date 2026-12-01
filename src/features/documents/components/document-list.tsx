"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FileSpreadsheet,
  FileText,
  FolderOpen,
  MessageSquare,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmModal } from "@/components/shared/confirm-modal";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { deleteDocumentAction } from "@/features/documents/actions/delete-document";
import { DocumentStatusBadge } from "@/features/documents/components/document-status-badge";
import type { DocumentSummary } from "@/features/documents/types/document.types";
import { formatDate, formatFileSize } from "@/lib/utils";

type DocumentListProps = {
  documents: DocumentSummary[];
};

export function DocumentList({ documents }: DocumentListProps) {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);
  const [targetToDelete, setTargetToDelete] = useState<DocumentSummary | null>(
    null
  );

  const handleConfirmDelete = async () => {
    if (!targetToDelete || isPending) return;
    const documentId = targetToDelete.id;

    setIsPending(true);
    try {
      const result = await deleteDocumentAction({ documentId });
      if (!result.success) {
        toast.error(result.message);
        return;
      }

      toast.success(result.message);
      setTargetToDelete(null);
      router.refresh();
    } finally {
      setIsPending(false);
    }
  };

  if (documents.length === 0) {
    return (
      <EmptyState
        icon={FolderOpen}
        title="No documents indexed yet"
        description="Upload a PDF manual, SOP, or CSV product catalog above to start asking grounded questions."
      />
    );
  }

  return (
    <>
      <div className="grid gap-3">
        {documents.map((doc) => (
          <Card key={doc.id} className="border-border/70">
            <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-start gap-3">
                <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border bg-muted/40">
                  {doc.fileType === "PDF" ? (
                    <FileText className="h-5 w-5 text-rose-500" />
                  ) : (
                    <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
                  )}
                </div>

                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate text-sm font-semibold text-foreground">
                      {doc.title}
                    </h3>
                    <Badge variant="outline" className="text-[11px]">
                      {doc.fileType}
                    </Badge>
                    <DocumentStatusBadge status={doc.status} />
                  </div>

                  <p className="truncate text-xs text-muted-foreground">
                    {doc.fileName} • {formatFileSize(doc.fileSize)} •{" "}
                    {doc.totalChunks} chunks • Added {formatDate(doc.createdAt)}
                  </p>

                  {doc.status === "FAILED" && doc.errorMessage ? (
                    <p className="text-xs text-destructive">
                      {doc.errorMessage}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                {doc.status === "READY" ? (
                  <Button
                    variant="outline"
                    size="sm"
                    nativeButton={false}
                    render={<Link href="/chat" />}
                  >
                    <MessageSquare className="mr-1.5 h-3.5 w-3.5" />
                    Ask AI
                  </Button>
                ) : null}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setTargetToDelete(doc)}
                  aria-label={`Delete ${doc.title}`}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <ConfirmModal
        open={Boolean(targetToDelete)}
        onOpenChange={(open) => {
          if (!open) setTargetToDelete(null);
        }}
        title="Delete document?"
        description={`This will permanently remove "${targetToDelete?.title ?? ""}" and all ${targetToDelete?.totalChunks ?? 0} indexed vector chunks.`}
        confirmLabel="Delete document"
        isPending={isPending}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}
