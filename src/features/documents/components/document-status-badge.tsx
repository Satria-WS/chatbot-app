import { CheckCircle2, Clock3, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { DocumentStatus } from "@/lib/generated/prisma/enums";

type DocumentStatusBadgeProps = {
  status: DocumentStatus;
};

export function DocumentStatusBadge({ status }: DocumentStatusBadgeProps) {
  if (status === "READY") {
    return (
      <Badge
        variant="secondary"
        className="gap-1 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
      >
        <CheckCircle2 className="h-3 w-3" />
        Ready
      </Badge>
    );
  }

  if (status === "PROCESSING") {
    return (
      <Badge
        variant="secondary"
        className="gap-1 bg-amber-500/10 text-amber-700 dark:text-amber-400"
      >
        <Clock3 className="h-3 w-3 animate-pulse" />
        Processing
      </Badge>
    );
  }

  return (
    <Badge
      variant="destructive"
      className="gap-1 bg-destructive/10 text-destructive"
    >
      <XCircle className="h-3 w-3" />
      Failed
    </Badge>
  );
}
