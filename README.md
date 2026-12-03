# DocuMind AI - RAG Document & Knowledge Assistant

> I architected and built the full-stack Next.js application, vector retrieval pipeline, and backend API using the **Google Gemini API (`gemini-3.5-flash-lite` for generation and `gemini-embedding-001` for 768-d embeddings)** with **Neon PostgreSQL (`pgvector`)**.

**Live Demo:** [https://chatbot-app-seven-zeta.vercel.app](https://chatbot-app-seven-zeta.vercel.app)

**Demo Account:** `test@gmail.com` / `123456789`

## Tech Stack & AI Flow

**Tech Stack:** Next.js 16 (App Router, React 19, TypeScript), Tailwind CSS v4, shadcn/ui, Better Auth, Prisma 7, Google Gemini API (`gemini-3.5-flash-lite` + `gemini-embedding-001`), Neon PostgreSQL with pgvector.

- **Ingestion:** An uploaded PDF or CSV is parsed, recursively chunked (800 chars, 150 overlap), embedded with `gemini-embedding-001`, and stored as 768-dimension vectors in pgvector.
- **Retrieval:** The user's question is embedded with the `RETRIEVAL_QUERY` task type, matched against that user's chunks via cosine similarity (HNSW index, top-5, minimum 0.45), and the excerpts are injected into a numbered-source prompt.
- **Generation:** `gemini-3.5-flash-lite` streams a grounded answer with inline `[Source N]` citations over SSE, or returns a deterministic "no relevant context" response when no chunk passes the similarity threshold.

## Local Setup & .env

**Required environment variables** (add these keys to `.env`; never commit the actual secret values):

```env
DATABASE_URL=
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=
NEXT_PUBLIC_APP_URL=
GEMINI_API_KEY=
GEMINI_CHAT_MODEL=
GEMINI_EMBEDDING_MODEL=
```

- `DATABASE_URL` - Neon/PostgreSQL connection string with pgvector enabled.
- `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL` - Better Auth session secret and app base URLs.
- `GEMINI_API_KEY` - server-only Google AI Studio key.
- `GEMINI_CHAT_MODEL`, `GEMINI_EMBEDDING_MODEL` - optional overrides; default to `gemini-3.5-flash-lite` and `gemini-embedding-001`.

**Run locally:**

```bash
npm install
npm run dev
```

Before the first run, enable pgvector and create the HNSW index with `prisma/init-pgvector.sql`, then push the schema:

```bash
npx prisma db push
npx prisma generate
```

Open [http://localhost:3000](http://localhost:3000), register, upload a PDF or the sample CSV (`public/samples/product-catalog.csv`), and start asking questions.
