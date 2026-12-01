"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { CitationItem } from "@/features/chat/types/chat.types";

type CitationCardProps = {
  citation: CitationItem;
};

export function CitationCard({ citation }: CitationCardProps) {
  const [expanded, setExpanded] = useState(false);
  const matchPercent = Math.round(citation.similarity * 100);

  return (
    <div className="rounded-lg border bg-background/80 text-xs transition-colors">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left hover:bg-muted/40"
        aria-expanded={expanded}
      >
        <div className="flex min-w-0 items-center gap-2">
          <Badge variant="secondary" className="shrink-0 font-mono text-[10px]">
            Source {citation.sourceIndex}
          </Badge>
          <FileText className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <span className="truncate font-medium text-foreground">
            {citation.fileName}
          </span>
          <span className="shrink-0 text-muted-foreground">
            • {citation.location}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] text-emerald-700 dark:text-emerald-400">
            {matchPercent}% match
          </span>
          {expanded ? (
            <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
          )}
        </div>
      </button>

      {expanded ? (
        <div className="border-t bg-muted/20 px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
          <p className="mb-1 text-[11px] font-medium text-foreground">
            {citation.documentTitle} ({citation.location})
          </p>
          <p className="whitespace-pre-wrap">{citation.snippet}</p>
        </div>
      ) : null}
    </div>
  );
}
