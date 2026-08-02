-- Additive migration: six isolated TAQADUM study-agent knowledge stores.
-- Adds new tables only. Existing application and Supabase tables/data are untouched.

CREATE TABLE "AgentDocument" (
    "id" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "exam" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "sourceLanguage" TEXT NOT NULL,
    "sourceLabel" TEXT,
    "sourceFileName" TEXT NOT NULL,
    "storagePath" TEXT,
    "mimeType" TEXT NOT NULL DEFAULT 'application/pdf',
    "byteSize" INTEGER NOT NULL,
    "checksumSha256" TEXT NOT NULL,
    "translationStatus" TEXT NOT NULL DEFAULT 'original',
    "reviewStatus" TEXT NOT NULL DEFAULT 'pending',
    "processingStatus" TEXT NOT NULL DEFAULT 'registered',
    "quarantineReason" TEXT,
    "uploadedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AgentDocument_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "AgentDocument_identity_check" CHECK (
      ("agentId" = 'saat-mathematics' AND "exam" = 'SAAT' AND "subject" = 'mathematics') OR
      ("agentId" = 'saat-physics' AND "exam" = 'SAAT' AND "subject" = 'physics') OR
      ("agentId" = 'saat-chemistry' AND "exam" = 'SAAT' AND "subject" = 'chemistry') OR
      ("agentId" = 'saat-biology' AND "exam" = 'SAAT' AND "subject" = 'biology') OR
      ("agentId" = 'gat-arabic' AND "exam" = 'GAT' AND "subject" = 'verbal_quantitative' AND "sourceLanguage" = 'ar') OR
      ("agentId" = 'gat-english' AND "exam" = 'GAT' AND "subject" = 'verbal_quantitative' AND "sourceLanguage" = 'en')
    ),
    CONSTRAINT "AgentDocument_language_check" CHECK ("sourceLanguage" IN ('ar', 'en')),
    CONSTRAINT "AgentDocument_pdf_check" CHECK ("mimeType" = 'application/pdf' AND "byteSize" > 0 AND "byteSize" <= 52428800),
    CONSTRAINT "AgentDocument_checksum_check" CHECK ("checksumSha256" ~ '^[0-9a-f]{64}$'),
    CONSTRAINT "AgentDocument_einstein_saat_only_check" CHECK ("sourceLabel" IS DISTINCT FROM 'Einstein_2027' OR "exam" = 'SAAT'),
    CONSTRAINT "AgentDocument_translation_status_check" CHECK ("translationStatus" IN ('original', 'translated', 'machine_translated')),
    CONSTRAINT "AgentDocument_review_status_check" CHECK ("reviewStatus" IN ('pending', 'approved', 'rejected', 'needs_review'))
);

CREATE UNIQUE INDEX "AgentDocument_agentId_checksumSha256_key" ON "AgentDocument"("agentId", "checksumSha256");
CREATE UNIQUE INDEX "AgentDocument_identity_key" ON "AgentDocument"("id", "agentId", "exam", "subject");
CREATE INDEX "AgentDocument_agentId_reviewStatus_processingStatus_idx" ON "AgentDocument"("agentId", "reviewStatus", "processingStatus");
CREATE INDEX "AgentDocument_exam_subject_sourceLanguage_idx" ON "AgentDocument"("exam", "subject", "sourceLanguage");
CREATE INDEX "AgentDocument_uploadedById_idx" ON "AgentDocument"("uploadedById");

CREATE TABLE "AgentChunk" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "exam" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "namespace" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "translationStatus" TEXT NOT NULL DEFAULT 'original',
    "reviewStatus" TEXT NOT NULL DEFAULT 'pending',
    "sourceFileName" TEXT NOT NULL,
    "sourcePage" INTEGER,
    "sourceTimestamp" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AgentChunk_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "AgentChunk_identity_namespace_check" CHECK (
      ("agentId" = 'saat-mathematics' AND "exam" = 'SAAT' AND "subject" = 'mathematics' AND "namespace" IN ('saat.mathematics.ar', 'saat.mathematics.en')) OR
      ("agentId" = 'saat-physics' AND "exam" = 'SAAT' AND "subject" = 'physics' AND "namespace" IN ('saat.physics.ar', 'saat.physics.en')) OR
      ("agentId" = 'saat-chemistry' AND "exam" = 'SAAT' AND "subject" = 'chemistry' AND "namespace" IN ('saat.chemistry.ar', 'saat.chemistry.en')) OR
      ("agentId" = 'saat-biology' AND "exam" = 'SAAT' AND "subject" = 'biology' AND "namespace" IN ('saat.biology.ar', 'saat.biology.en')) OR
      ("agentId" = 'gat-arabic' AND "exam" = 'GAT' AND "subject" = 'verbal_quantitative' AND "namespace" = 'gat.verbal_quantitative.ar') OR
      ("agentId" = 'gat-english' AND "exam" = 'GAT' AND "subject" = 'verbal_quantitative' AND "namespace" = 'gat.verbal_quantitative.en')
    ),
    CONSTRAINT "AgentChunk_language_namespace_check" CHECK ("namespace" LIKE '%.' || "language" AND "language" IN ('ar', 'en')),
    CONSTRAINT "AgentChunk_citation_check" CHECK (
      ("sourcePage" IS NOT NULL AND "sourcePage" > 0 AND "sourceTimestamp" IS NULL) OR
      ("sourcePage" IS NULL AND "sourceTimestamp" IS NOT NULL AND "sourceTimestamp" >= 0)
    ),
    CONSTRAINT "AgentChunk_translation_status_check" CHECK ("translationStatus" IN ('original', 'translated', 'machine_translated')),
    CONSTRAINT "AgentChunk_review_status_check" CHECK ("reviewStatus" IN ('pending', 'approved', 'rejected', 'needs_review'))
);

CREATE INDEX "AgentChunk_namespace_reviewStatus_idx" ON "AgentChunk"("namespace", "reviewStatus");
CREATE INDEX "AgentChunk_agentId_language_reviewStatus_idx" ON "AgentChunk"("agentId", "language", "reviewStatus");
CREATE INDEX "AgentChunk_documentId_idx" ON "AgentChunk"("documentId");

ALTER TABLE "AgentDocument" ADD CONSTRAINT "AgentDocument_uploadedById_fkey"
  FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AgentChunk" ADD CONSTRAINT "AgentChunk_document_identity_fkey"
  FOREIGN KEY ("documentId", "agentId", "exam", "subject")
  REFERENCES "AgentDocument"("id", "agentId", "exam", "subject") ON DELETE CASCADE ON UPDATE CASCADE;
