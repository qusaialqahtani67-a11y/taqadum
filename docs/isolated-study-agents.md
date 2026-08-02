# Isolated study-agent architecture

TAQADUM currently defines four independent study agents, all for SAAT:

| Agent ID | Exam | Subject | Retrieval namespaces |
|---|---|---|---|
| `saat-mathematics` | SAAT | Mathematics | `saat.mathematics.ar`, `saat.mathematics.en` |
| `saat-physics` | SAAT | Physics | `saat.physics.ar`, `saat.physics.en` |
| `saat-biology` | SAAT | Biology | `saat.biology.ar`, `saat.biology.en` |
| `saat-chemistry` | SAAT | Chemistry | `saat.chemistry.ar`, `saat.chemistry.en` |

GAT currently has no study agents. Its public area contains English and Math sections only. GAT agents may be added later as a separate project, but no GAT request can use a SAAT agent or namespace.

## Hard isolation

- `lib/agents/registry.ts` is the only source of agent identity.
- `lib/agents/routing.ts` derives exam, subject, language, and namespace from a validated agent ID. Client-supplied exam, subject, and namespace values are never used.
- `AgentChunk` uses a composite foreign key to its `AgentDocument`, including `agentId`, `exam`, and `subject`. Cross-agent chunks fail at the database layer.
- PostgreSQL check constraints bind every agent to its exact exam, subject, language, and namespace.
- Retrieval must use `buildRetrievalFilter(agentId, language)` and require `reviewStatus = approved`.
- GAT has no active study-agent ID or namespace.
- The four SAAT subjects never share a namespace.
- `Einstein_2027` is accepted only for SAAT. A GAT upload carrying that source label returns a quarantine response and is never silently relabelled.

## Bilingual data

Arabic source chunks and English translations are stored in different namespaces. Translated or machine-translated content always starts with `reviewStatus = pending`; it is excluded from retrieval until a human approves it. Every chunk must cite exactly one source location:

- PDF: `sourceFileName` + positive `sourcePage`
- Audio/video: `sourceFileName` + non-negative `sourceTimestamp`

The bilingual Einstein extraction artifacts remain in the separate data/workflow repository and are not copied into the web application repository.

## PDF ingestion boundary

`POST /api/admin/agents/documents` registers metadata for an object that was already uploaded to configured Supabase Storage.

Security properties:

- authenticated administrators only;
- `application/pdf` only;
- maximum 50 MiB;
- Unicode/Arabic filenames supported, with traversal/control characters rejected;
- SHA-256 checksum required and unique per agent;
- object path must start with the selected agent ID;
- storage object existence is checked before registration;
- agent scope is derived server-side;
- no OCR, translation, embeddings, or chat result is fabricated.

The endpoint returns `503 agent_storage_not_configured` until `AGENT_STORAGE_BUCKET` and the existing server-only Supabase administration variables are configured. A future signed-upload endpoint should place files under `{agentId}/{serverGeneratedId}-{safeFilename}` and must not expose the service-role key.

## Remaining provider integration

A real chat pipeline still needs explicitly selected/configured providers for:

1. PDF text extraction/OCR and video transcription.
2. Arabic-to-English translation with review workflow.
3. Embeddings and vector retrieval.
4. An answer-generation model.
5. Supabase Storage bucket configuration.

The model gateway must:

1. authenticate the student with `requireUser` (subscriptions are deferred);
2. derive the retrieval filter server-side;
3. query only the exact namespace with `reviewStatus = approved`;
4. include filename and page/timestamp citations in the prompt and response;
5. return a clear not-configured/no-evidence response rather than answer from another agent or general memory.
