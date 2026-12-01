"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FileSpreadsheet, FileText, Loader2, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn, formatFileSize } from "@/lib/utils";
import { MAX_DOCUMENT_SIZE_BYTES } from "@/features/documents/schemas/document-schema";

export function DocumentUploadDropzone() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [customTitle, setCustomTitle] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const validateAndSelectFile = (file: File | null) => {
    if (!file) return;

    const lower = file.name.toLowerCase();
    if (!lower.endsWith(".pdf") && !lower.endsWith(".csv")) {
      toast.error("Unsupported file type. Please upload a PDF or CSV file.");
      return;
    }

    if (file.size === 0) {
      toast.error("Selected file is empty.");
      return;
    }

    if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
      toast.error("File exceeds the 10 MB maximum upload size.");
      return;
    }

    setSelectedFile(file);
    if (!customTitle.trim()) {
      setCustomTitle(file.name.replace(/\.(pdf|csv)$/i, ""));
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0] ?? null;
    validateAndSelectFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      toast.error("Please select a PDF or CSV file first.");
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      if (customTitle.trim()) {
        formData.append("title", customTitle.trim());
      }

      const response = await fetch("/api/documents/upload", {
        method: "POST",
        body: formData,
      });

      const payload = (await response.json()) as {
        success?: boolean;
        message?: string;
        data?: { totalChunks?: number };
      };

      if (!response.ok || !payload.success) {
        toast.error(payload.message || "Document upload failed.");
        router.refresh();
        return;
      }

      toast.success(
        payload.message ||
          `Indexed ${payload.data?.totalChunks ?? 0} chunks successfully.`
      );
      setSelectedFile(null);
      setCustomTitle("");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      router.refresh();
    } catch {
      toast.error("Network error while uploading document.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Card className="border-border/70">
      <CardContent className="p-5 sm:p-6">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          className={cn(
            "flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors",
            isDragging
              ? "border-primary bg-primary/5"
              : "border-border hover:border-primary/50 hover:bg-muted/30"
          )}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.csv,application/pdf,text/csv"
            className="hidden"
            onChange={(e) =>
              validateAndSelectFile(e.target.files?.[0] ?? null)
            }
            disabled={isUploading}
          />
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
            <UploadCloud className="h-5 w-5" />
          </div>
          <p className="text-sm font-medium text-foreground">
            Drag &amp; drop a PDF or CSV here, or click to browse
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Supports SOPs, technical manuals (.pdf), and catalogs/tables (.csv) up to 10 MB.
          </p>
        </div>

        {selectedFile ? (
          <div className="mt-4 flex flex-col gap-4 rounded-xl border bg-muted/20 p-4 sm:flex-row sm:items-end">
            <div className="flex flex-1 items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-background border">
                {selectedFile.name.toLowerCase().endsWith(".pdf") ? (
                  <FileText className="h-4 w-4 text-rose-500" />
                ) : (
                  <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate text-sm font-medium text-foreground">
                    {selectedFile.name}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    ({formatFileSize(selectedFile.size)})
                  </span>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="document-title" className="text-xs">
                    Document title
                  </Label>
                  <Input
                    id="document-title"
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder="e.g., Employee Onboarding SOP"
                    disabled={isUploading}
                    className="h-8 bg-background"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setSelectedFile(null);
                  setCustomTitle("");
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
                disabled={isUploading}
              >
                Clear
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleUpload}
                disabled={isUploading}
              >
                {isUploading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Parsing &amp; indexing...
                  </>
                ) : (
                  "Upload & Index"
                )}
              </Button>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
