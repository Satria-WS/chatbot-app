import { Suspense } from "react";
import { DocumentList } from "@/features/documents/components/document-list";
import { DocumentUploadDropzone } from "@/features/documents/components/document-upload-dropzone";
import { getDocuments } from "@/features/documents/queries/get-documents";

async function DocumentsSection() {
  const documents = await getDocuments();
  return <DocumentList documents={documents} />;
}

export default function DocumentsPage() {
  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Knowledge Base
        </h1>
        <p className="text-sm text-muted-foreground">
          Upload PDF and CSV files to chunk, embed, and index them for RAG Q&amp;A.
        </p>
      </div>

      <DocumentUploadDropzone />

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Indexed Documents
        </h2>
        <Suspense
          fallback={
            <div className="space-y-3">
              <div className="h-20 animate-pulse rounded-xl border bg-muted/30" />
              <div className="h-20 animate-pulse rounded-xl border bg-muted/30" />
            </div>
          }
        >
          <DocumentsSection />
        </Suspense>
      </section>
    </main>
  );
}
