================================================================================
PROJECT IMPLEMENTATION PLAN: DOCUMIND AI (RAG DOCUMENT & KNOWLEDGE ASSISTANT)
================================================================================

1. PROJECT METADATA & OVERVIEW

--------------------------------------------------------------------------------

* Project Title   : DocuMind AI â€” RAG Document & Knowledge Assistant
* Version / Date  : v1.0.0 - 2026-12-01
* Core Purpose    : Full-stack AI knowledge assistant that allows users to upload
                    PDF and CSV files (SOPs, product catalogs, technical docs)
                    and ask natural-language questions with grounded, streaming
                    answers and verifiable source citations (file, page/row).
* Target Roles    : Guest (Landing & Demo), Authenticated User (Knowledge Base & Chat)
* Architecture    : Full-Stack Next.js (App Router) - Feature-Based + Thin Routing
* AI & Vector Stack:
  * LLM Generation : Gemini API (gemini-3.5-flash via OpenAI-compatible endpoint)
  * Embeddings     : Google Gemini API (text-embedding-004, 768 dimensions)
  * Vector Store   : PostgreSQL (Neon) + pgvector extension via Prisma ORM

1. DEPENDENCIES & INSTALLATION COMMANDS

--------------------------------------------------------------------------------
Run the following commands to initialize the RAG chatbot stack:

[Step 2.1] Create Next.js Project (TypeScript, Tailwind CSS, ESLint, App Router)
  npx create-next-app@latest documind-rag-assistant --typescript --tailwind --eslint --app --src-dir

[Step 2.2] Core Backend, Database & Validation Dependencies
  npm install zod prisma @prisma/client
  npm install -D prisma

[Step 2.3] Authentication & Security
  npm install better-auth

[Step 2.4] UI, Icons, Markdown Rendering & Form Utilities
  npm install lucide-react clsx tailwind-merge sonner react-markdown remark-gfm
  npx shadcn@latest init
  npx shadcn@latest add button input label card dialog form badge scroll-area separator tabs

[Step 2.5] AI SDKs & Document Parsers (PDF & CSV)
  npm install openai @google/generative-ai pdf-parse papaparse
  npm install -D @types/pdf-parse @types/papaparse

1. DATABASE SCHEMA & CORE ENTITIES

--------------------------------------------------------------------------------
Define models and pgvector extension in prisma/schema.prisma:

* PostgreSQL Extension:
  * Enable `vector` extension in Neon/PostgreSQL (`CREATE EXTENSION IF NOT EXISTS vector;`)

* Entity 1: User
  * Fields: id (PK, cuid), name, email (Unique), passwordHash, role, createdAt, updatedAt

* Entity 2: Document
  * Fields: id (PK, cuid), userId (FK -> User.id), title, fileName,
            fileType ("PDF" | "CSV"), fileSize (Int),
            status ("PROCESSING" | "READY" | "FAILED"),
            totalChunks (Int), errorMessage (String?), createdAt, updatedAt

* Entity 3: DocumentChunk
  * Fields: id (PK, cuid), documentId (FK -> Document.id),
            content (Text), chunkIndex (Int),
            metadata (Json -> { pageNumber?: number, rowRange?: string, section?: string }),
            embedding (Unsupported("vector(768)")), createdAt

* Entity 4: ChatSession
  * Fields: id (PK, cuid), userId (FK -> User.id), title,
            documentIds (String[] -> optional filter for scoped Q&A),
            createdAt, updatedAt

* Entity 5: ChatMessage
  * Fields: id (PK, cuid), sessionId (FK -> ChatSession.id),
            role ("user" | "assistant"), content (Text),
            citations (Json? -> [{ chunkId, documentId, fileName, location, snippet, similarity }]),
            createdAt

* Relationships & Indexes:
  * One User has many Documents and ChatSessions (onDelete: Cascade).
  * One Document has many DocumentChunks (onDelete: Cascade).
  * One ChatSession has many ChatMessages (onDelete: Cascade).
  * Create HNSW index on DocumentChunk(embedding vector_cosine_ops) for fast similarity search.

1. DIRECTORY STRUCTURE (FEATURE-BASED ARCHITECTURE)

--------------------------------------------------------------------------------
Strictly follow this layout. Keep src/app/ thin and domain-free.

â”œâ”€â”€ prisma/
â”‚   â”œâ”€â”€ schema.prisma               # Database models, relations & vector field
â”‚   â””â”€â”€ seed.ts                     # Optional sample SOP/catalog seed script
â”œâ”€â”€ public/                         # Static assets (icons, sample PDF/CSV for demo)
â”œâ”€â”€ src/
â”‚   â”œâ”€â”€ app/                        # 1. ROUTING LAYER (URLs, Layouts, Loading/Error)
â”‚   â”‚   â”œâ”€â”€ (public)/               # Unauthenticated landing page
â”‚   â”‚   â”‚   â””â”€â”€ page.tsx
â”‚   â”‚   â”œâ”€â”€ (auth)/                 # Auth routes (URL excludes "(auth)")
â”‚   â”‚   â”‚   â”œâ”€â”€ layout.tsx
â”‚   â”‚   â”‚   â”œâ”€â”€ login/page.tsx
â”‚   â”‚   â”‚   â””â”€â”€ register/page.tsx
â”‚   â”‚   â”œâ”€â”€ (dashboard)/            # Protected routes (Requires Auth)
â”‚   â”‚   â”‚   â”œâ”€â”€ layout.tsx          # App Shell (Sidebar, Navbar, Session Check)
â”‚   â”‚   â”‚   â”œâ”€â”€ documents/
â”‚   â”‚   â”‚   â”‚   â”œâ”€â”€ page.tsx        # Knowledge base list & upload UI
â”‚   â”‚   â”‚   â”‚   â”œâ”€â”€ loading.tsx
â”‚   â”‚   â”‚   â”‚   â””â”€â”€ error.tsx
â”‚   â”‚   â”‚   â””â”€â”€ chat/
â”‚   â”‚   â”‚       â”œâ”€â”€ page.tsx        # New chat / session redirect
â”‚   â”‚   â”‚       â”œâ”€â”€ [sessionId]/
â”‚   â”‚   â”‚       â”‚   â”œâ”€â”€ page.tsx    # Active RAG chat workspace
â”‚   â”‚   â”‚       â”‚   â”œâ”€â”€ loading.tsx
â”‚   â”‚   â”‚       â”‚   â””â”€â”€ error.tsx
â”‚   â”‚   â”œâ”€â”€ api/                    # Auth callbacks, file ingestion & SSE streaming
â”‚   â”‚   â”‚   â”œâ”€â”€ auth/[...all]/route.ts
â”‚   â”‚   â”‚   â”œâ”€â”€ documents/upload/route.ts
â”‚   â”‚   â”‚   â””â”€â”€ chat/stream/route.ts
â”‚   â”‚   â”œâ”€â”€ globals.css
â”‚   â”‚   â””â”€â”€ layout.tsx              # Root layout (Fonts, Theme, Toaster)
â”‚   â”‚
â”‚   â”œâ”€â”€ features/                   # 2. DOMAIN LAYER (Grouped by feature)
â”‚   â”‚   â”œâ”€â”€ auth/
â”‚   â”‚   â”‚   â”œâ”€â”€ actions/            # login.ts, register.ts, logout.ts
â”‚   â”‚   â”‚   â”œâ”€â”€ components/         # login-form.tsx, register-form.tsx
â”‚   â”‚   â”‚   â”œâ”€â”€ schemas/            # auth-schema.ts (Zod)
â”‚   â”‚   â”‚   â””â”€â”€ types/              # auth.types.ts
â”‚   â”‚   â”‚
â”‚   â”‚   â”œâ”€â”€ documents/              # Knowledge Base & Ingestion Pipeline
â”‚   â”‚   â”‚   â”œâ”€â”€ actions/            # delete-document.ts, reindex-document.ts
â”‚   â”‚   â”‚   â”œâ”€â”€ queries/            # get-documents.ts, get-document-by-id.ts
â”‚   â”‚   â”‚   â”œâ”€â”€ services/           # parse-pdf.ts, parse-csv.ts, chunk-text.ts, ingest-document.ts
â”‚   â”‚   â”‚   â”œâ”€â”€ components/         # document-upload-dropzone.tsx, document-list.tsx, document-status-badge.tsx
â”‚   â”‚   â”‚   â”œâ”€â”€ schemas/            # document-schema.ts
â”‚   â”‚   â”‚   â””â”€â”€ types/              # document.types.ts
â”‚   â”‚   â”‚
â”‚   â”‚   â””â”€â”€ chat/                   # Vector Retrieval, Streaming & Citations
â”‚   â”‚       â”œâ”€â”€ actions/            # create-session.ts, delete-session.ts, save-message.ts
â”‚   â”‚       â”œâ”€â”€ queries/            # get-sessions.ts, get-session-messages.ts, search-similar-chunks.ts
â”‚   â”‚       â”œâ”€â”€ components/         # chat-interface.tsx, message-bubble.tsx, citation-card.tsx, document-selector.tsx
â”‚   â”‚       â”œâ”€â”€ hooks/              # use-rag-stream.ts
â”‚   â”‚       â”œâ”€â”€ schemas/            # chat-schema.ts
â”‚   â”‚       â””â”€â”€ types/              # chat.types.ts
â”‚   â”‚
â”‚   â”œâ”€â”€ components/                 # 3. SHARED UI LAYER (Domain-agnostic)
â”‚   â”‚   â”œâ”€â”€ ui/                     # Base primitives (shadcn/ui components)
â”‚   â”‚   â””â”€â”€ shared/                 # Cross-feature UI (navbar, empty-state, confirm-modal)
â”‚   â”‚
â”‚   â”œâ”€â”€ lib/                        # 4. INFRASTRUCTURE & CONFIG
â”‚   â”‚   â”œâ”€â”€ db.ts                   # Singleton Prisma client instance
â”‚   â”‚   â”œâ”€â”€ auth.ts                 # Auth config & server session helpers
â”‚   â”‚   â”œâ”€â”€ gemini-chat.ts           # Gemini chat client (OpenAI SDK + baseURL)
â”‚   â”‚   â”œâ”€â”€ embeddings.ts           # Gemini text-embedding-004 client & batching
â”‚   â”‚   â””â”€â”€ utils.ts                # Formatters (file size, date) & cn() helper
â”‚   â”‚
â”‚   â”œâ”€â”€ types/                      # 5. GLOBAL TYPES
â”‚   â”‚   â””â”€â”€ action-response.ts      # Standardized Server Action return contract
â”‚   â”‚
â”‚   â””â”€â”€ middleware.ts               # Edge/Server route guard & role redirects
â”œâ”€â”€ .env                            # Local secrets (gitignored)
â””â”€â”€ .env.example                    # Safe template of required env variables

1. FEATURE SPECIFICATIONS (QUERIES, SERVICES & ACTIONS)

--------------------------------------------------------------------------------
[Feature 1: documents (Ingestion & Knowledge Base)]

* Queries (src/features/documents/queries/):
  * get-documents.ts       : Fetch user's documents ordered by createdAt DESC with status & chunk count.
  * get-document-by-id.ts  : Fetch single document metadata & sample chunks scoped to userId.
* Services (src/features/documents/services/):
  * parse-pdf.ts           : Extract text per page using pdf-parse, preserving pageNumber metadata.
  * parse-csv.ts           : Parse CSV rows via papaparse into readable "Column: Value" blocks with rowRange metadata.
  * chunk-text.ts          : Recursive character splitter (~800 chars, 150 overlap) preserving source metadata.
  * ingest-document.ts     : Orchestrate Parse -> Chunk -> Batch Embed (Gemini) -> Raw SQL INSERT into DocumentChunk -> Update status to READY.
* Actions & Routes:
  * POST /api/documents/upload : Validate file type (PDF/CSV) & max size (10MB), create Document record, trigger ingest-document.ts.
  * delete-document.ts     : Verify ownership -> Delete document & cascaded vectors -> revalidatePath("/documents").

[Feature 2: chat (RAG Retrieval & Streaming Q&A)]

* Queries (src/features/chat/queries/):
  * get-sessions.ts        : Fetch user's chat sessions ordered by updatedAt DESC.
  * get-session-messages.ts: Fetch full message history + stored citations for a session scoped to userId.
  * search-similar-chunks.ts: Embed user query via Gemini -> Execute Prisma `$queryRaw` cosine similarity (`1 - (embedding <=> queryVector::vector)`) filtered by userId and optional documentIds (topK = 5, threshold >= 0.45).
* Actions & Routes:
  * create-session.ts      : Create new ChatSession (optionally scoped to selected documentIds) -> revalidatePath("/chat").
  * delete-session.ts      : Verify ownership -> Delete ChatSession -> revalidatePath("/chat").
  * POST /api/chat/stream  :
        1. Authenticate session & validate prompt via Zod.
        2. Save user message to ChatMessage.
        3. Run search-similar-chunks.ts to retrieve top-5 context chunks.
        4. Build grounded system prompt instructing Gemini (`gemini-3.5-flash`) to cite sources using `[Source 1]`, `[Source 2]`, etc., and refuse outside-context claims.
        5. Stream tokens via SSE; send final metadata event containing structured `citations[]` and persist assistant ChatMessage.

1. STRICT CODING RULES & AI AGENT GUARDRAILS

--------------------------------------------------------------------------------
[Rule 1] Naming Conventions

* Use kebab-case for ALL files and directories (e.g., citation-card.tsx).
* Use PascalCase for React component names and TypeScript types/interfaces.
* Use camelCase for functions, variables, and Server Actions.

[Rule 2] Unidirectional Import Flow

* src/app/       -> MAY import from features/, components/, lib/, types/.
* src/features/  -> MAY import from components/, lib/, types/.
* src/features/  -> MUST NOT import from src/app/.
* Cross-feature imports are FORBIDDEN. Move shared code to components/shared/ or lib/.

[Rule 3] Separation of Reads (Queries) and Writes (Actions)

* NEVER write direct database queries inside src/app/**/page.tsx.
* All SELECT operations go into features/<name>/queries/ (Server-only).
* All INSERT/UPDATE/DELETE operations go into features/<name>/actions/ with
    "use server" directive and call revalidatePath() upon success.

[Rule 4] Standardized Server Action Contract (src/types/action-response.ts)
  Every Server Action MUST return this exact shape:

    export type ActionResponse<T = null> = {
      success: boolean;
      message: string;
      data?: T;
      errors?: Record<string, string[]>;
    };

[Rule 5] Security & Data Isolation

* Validate 100% of inputs on the server using Zod schemas.
* Always verify authenticated session inside every query, action, and API route.
* Always scope vector similarity queries by `Document.userId = session.user.id`
    so users can NEVER retrieve chunks from another user's private files.
* Never expose GEMINI_API_KEY in NEXT_PUBLIC_ variables.

[Rule 6] RAG Grounding & Citation Integrity

* Enforce strict context grounding in the system prompt: if similarity results
    are empty or below threshold, respond clearly that the uploaded documents do
    not contain the answer.
* Never send raw 768-float embedding arrays to the client; only return text
    snippets, document titles, page/row metadata, and similarity scores.

1. STEP-BY-STEP EXECUTION PLANNING (ROADMAP)

--------------------------------------------------------------------------------
[PHASE 1] Project Setup & Vector Infrastructure
  [ ] Initialize Next.js app and install dependencies from Section 2.
  [ ] Configure .env and .env.example (DATABASE_URL, AUTH_SECRET, GEMINI_API_KEY).
  [ ] Enable `pgvector` in Neon PostgreSQL and run `npx prisma db push`.
  [ ] Create singleton clients: src/lib/db.ts, src/lib/gemini-chat.ts, src/lib/embeddings.ts.
  [ ] Define global ActionResponse<T> type in src/types/action-response.ts.

[PHASE 2] Authentication & Route Protection
  [ ] Configure better-auth in src/lib/auth.ts and src/app/api/auth/[...all]/route.ts.
  [ ] Build login/register schemas, actions, and forms in src/features/auth/.
  [ ] Implement src/middleware.ts to protect /documents and /chat routes.

[PHASE 3] Document Ingestion Pipeline (PDF & CSV)
  [ ] Build parse-pdf.ts, parse-csv.ts, chunk-text.ts, and ingest-document.ts.
  [ ] Create POST /api/documents/upload route with file size/MIME validation.
  [ ] Build get-documents.ts, delete-document.ts, and UI components (dropzone + table).
  [ ] Test uploading 1 sample SOP PDF and 1 sample Product Catalog CSV; verify chunk count in DB.

[PHASE 4] Vector Search, Gemini Streaming & Citation UI
  [ ] Implement search-similar-chunks.ts using cosine similarity (`<=>`) in Prisma `$queryRaw`.
  [ ] Build POST /api/chat/stream combining retrieval + Gemini streaming + citation JSON payload.
  [ ] Build chat-interface.tsx, use-rag-stream.ts, and expandable citation-card.tsx (showing file name, page/row number, and matched snippet).
  [ ] Add document filter selector so users can query all files or specific files.

[PHASE 5] Polish, Deployment & Ryvo Portfolio Prep
  [ ] Add loading.tsx, error.tsx, empty-state UI, and toast notifications (sonner).
  [ ] Run `npm run build` and `npx tsc --noEmit` to ensure zero type/build errors.
  [ ] Deploy to Vercel + Neon, preload 2 demo files (SOP & Product Catalog), and record a 45-second demo video showing PDF/CSV citation accuracy
================================================================================
