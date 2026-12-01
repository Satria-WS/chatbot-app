"use client";

import { useState, useTransition } from "react";
import { Check, FileSpreadsheet, FileText, Filter } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { updateSessionDocumentsAction } from "@/features/chat/actions/save-message";
import type { ChatDocumentOption } from "@/features/chat/types/chat.types";
import { cn } from "@/lib/utils";

type DocumentSelectorProps = {
  sessionId: string;
  documents: ChatDocumentOption[];
  selectedIds: string[];
  onChange: (nextIds: string[]) => void;
};

export function DocumentSelector({
  sessionId,
  documents,
  selectedIds,
  onChange,
}: DocumentSelectorProps) {
  const [open, setOpen] = useState(false);
  const [draftIds, setDraftIds] = useState<string[]>(selectedIds);
  const [isPending, startTransition] = useTransition();

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setDraftIds(selectedIds);
    }
    setOpen(nextOpen);
  };

  const toggleDoc = (id: string) => {
    setDraftIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSave = () => {
    startTransition(async () => {
      const result = await updateSessionDocumentsAction({
        sessionId,
        documentIds: draftIds,
      });

      if (!result.success) {
        toast.error(result.message);
        return;
      }

      const persisted = result.data?.documentIds ?? draftIds;
      onChange(persisted);
      toast.success(result.message);
      setOpen(false);
    });
  };

  const scopeLabel =
    selectedIds.length === 0
      ? `All documents (${documents.length})`
      : `${selectedIds.length} selected`;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <Button variant="outline" size="sm" className="gap-1.5">
            <Filter className="h-3.5 w-3.5" />
            <span>Scope: {scopeLabel}</span>
          </Button>
        }
      />

      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Filter Knowledge Base Scope</DialogTitle>
          <DialogDescription>
            Select specific documents to restrict retrieval, or leave all
            unchecked to search your entire ready knowledge base.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-72 space-y-2 overflow-y-auto py-1">
          {documents.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No ready documents available yet. Upload a PDF or CSV in Knowledge Base.
            </p>
          ) : (
            documents.map((doc) => {
              const isSelected = draftIds.includes(doc.id);
              return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => toggleDoc(doc.id)}
                  className={cn(
                    "flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors",
                    isSelected
                      ? "border-primary bg-primary/5"
                      : "border-border hover:bg-muted/40"
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {doc.fileType === "PDF" ? (
                      <FileText className="h-4 w-4 shrink-0 text-rose-500" />
                    ) : (
                      <FileSpreadsheet className="h-4 w-4 shrink-0 text-emerald-600" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {doc.title}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {doc.fileName} • {doc.totalChunks} chunks
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Badge variant="outline" className="text-[10px]">
                      {doc.fileType}
                    </Badge>
                    <span
                      className={cn(
                        "flex h-5 w-5 items-center justify-center rounded border",
                        isSelected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-muted-foreground/40"
                      )}
                    >
                      {isSelected ? <Check className="h-3.5 w-3.5" /> : null}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <DialogFooter className="flex items-center justify-between gap-2 sm:justify-between">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setDraftIds([])}
            disabled={isPending || draftIds.length === 0}
          >
            Search all
          </Button>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setOpen(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSave}
              disabled={isPending}
            >
              Apply scope
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
