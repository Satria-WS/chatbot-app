import Link from "next/link";
import {
  ArrowRight,
  Database,
  FileSpreadsheet,
  FileText,
  Lock,
  SearchCheck,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const FEATURES = [
  {
    icon: FileText,
    title: "PDF & CSV Knowledge Ingestion",
    description:
      "Upload SOPs, technical manuals, and structured product catalogs. Every page number and CSV row range is preserved during chunking.",
  },
  {
    icon: Database,
    title: "pgvector HNSW Semantic Search",
    description:
      "768-dimensional Gemini embeddings stored in PostgreSQL with cosine similarity filtering scoped strictly per user.",
  },
  {
    icon: SearchCheck,
    title: "Streaming Answers with Verifiable Citations",
    description:
      "DeepSeek streams grounded responses with inline [Source N] markers and expandable cards showing exact file, page/row, and snippet.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="border-b bg-background/80 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2 font-semibold tracking-tight text-foreground"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Sparkles className="h-4 w-4" />
            </span>
            <span>DocuMind AI</span>
          </Link>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              nativeButton={false}
              render={<Link href="/login" />}
            >
              Sign in
            </Button>
            <Button
              size="sm"
              nativeButton={false}
              render={<Link href="/register" />}
            >
              Get started
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="secondary" className="mb-4 gap-1.5 px-3 py-1">
              <Lock className="h-3 w-3" />
              Private RAG Workspace • DeepSeek + Gemini + pgvector
            </Badge>

            <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              Ask your PDFs &amp; CSVs anything. Verify every claim.
            </h1>

            <p className="mt-5 text-base leading-relaxed text-muted-foreground sm:text-lg">
              DocuMind AI turns SOPs, product catalogs, and technical manuals
              into a searchable knowledge base with streaming, citation-backed
              answers—never ungrounded guesses.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button
                size="lg"
                nativeButton={false}
                render={<Link href="/register" />}
              >
                Create free workspace
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="lg"
                nativeButton={false}
                render={<Link href="/login" />}
              >
                Sign in to existing workspace
              </Button>
            </div>
          </div>

          <div className="mt-16 grid gap-5 md:grid-cols-3">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <Card key={feature.title} className="border-border/70">
                  <CardHeader>
                    <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" />
                    </div>
                    <CardTitle className="text-base">{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {feature.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <div className="mt-12 rounded-2xl border bg-muted/30 p-6 sm:p-8">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                  <span>Try with a sample CSV catalog</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Download our sample product catalog CSV and upload it inside
                  your Knowledge Base after signing in.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={<a href="/samples/product-catalog.csv" download />}
              >
                Download sample CSV
              </Button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
