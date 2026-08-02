import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { resolveAgentRouting } from "@/lib/agents/routing";
import {
  deriveInitialReviewStatus,
  validatePdfUpload,
  type AgentReviewStatus,
  type TranslationStatus,
} from "@/lib/agents/validation";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const registrationSchema = z
  .object({
    agentId: z.string(),
    language: z.enum(["ar", "en"]),
    sourceLabel: z.string().trim().min(1).max(100).nullable().optional(),
    sourceFileName: z.string().min(1).max(160),
    storagePath: z.string().min(1).max(500),
    mimeType: z.literal("application/pdf"),
    byteSize: z.number().int().positive(),
    checksumSha256: z.string().regex(/^[0-9a-f]{64}$/),
    translationStatus: z.enum(["original", "translated", "machine_translated"]).default("original"),
    requestedReviewStatus: z.enum(["pending", "approved", "rejected", "needs_review"]).default("pending"),
  })
  .strict();

function json(status: number, body: Record<string, unknown>) {
  return NextResponse.json(body, { status });
}

/**
 * Registers metadata for an already-uploaded PDF. It never accepts bytes,
 * invents OCR/AI output, or trusts caller-supplied exam/subject/namespace.
 * A future signed-upload endpoint must place the object under
 * `${agentId}/...`; this endpoint verifies that object exists first.
 */
export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return json(401, { error: "unauthorized" });

  const user = await prisma.user.findUnique({ where: { id: session.userId } });
  if (!user) return json(401, { error: "unauthorized" });
  if (user.role !== "admin") return json(403, { error: "admin_required" });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json(400, { error: "invalid_json" });
  }

  const parsed = registrationSchema.safeParse(body);
  if (!parsed.success) {
    return json(400, { error: "invalid_registration", details: parsed.error.flatten() });
  }

  const input = parsed.data;
  const upload = validatePdfUpload({
    mimeType: input.mimeType,
    byteSize: input.byteSize,
    filename: input.sourceFileName,
  });
  if (!upload.ok) return json(400, { error: upload.reason });

  const routing = resolveAgentRouting({
    agentId: input.agentId,
    language: input.language,
    sourceLabel: input.sourceLabel,
  });
  if (!routing.ok) {
    return json(422, {
      error: routing.reason,
      quarantine: routing.quarantine,
    });
  }

  if (
    !input.storagePath.startsWith(`${routing.agentId}/`) ||
    input.storagePath.includes("..") ||
    input.storagePath.startsWith("/")
  ) {
    return json(400, { error: "storage_path_must_match_agent" });
  }

  const bucket = process.env.AGENT_STORAGE_BUCKET;
  if (!bucket) {
    return json(503, {
      error: "agent_storage_not_configured",
      registered: false,
    });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.storage.from(bucket).createSignedUrl(input.storagePath, 60);
    if (error) return json(400, { error: "uploaded_pdf_not_found" });
  } catch {
    return json(503, { error: "agent_storage_not_configured", registered: false });
  }

  const reviewStatus = deriveInitialReviewStatus(
    input.translationStatus as TranslationStatus,
    input.requestedReviewStatus as AgentReviewStatus,
  );

  const document = await prisma.agentDocument.upsert({
    where: {
      agentId_checksumSha256: {
        agentId: routing.agentId,
        checksumSha256: input.checksumSha256,
      },
    },
    create: {
      agentId: routing.agentId,
      exam: routing.exam,
      subject: routing.subject,
      sourceLanguage: routing.language,
      sourceLabel: input.sourceLabel ?? null,
      sourceFileName: input.sourceFileName.normalize("NFC"),
      storagePath: input.storagePath,
      mimeType: input.mimeType,
      byteSize: input.byteSize,
      checksumSha256: input.checksumSha256,
      translationStatus: input.translationStatus,
      reviewStatus,
      processingStatus: "registered",
      uploadedById: user.id,
    },
    update: {
      storagePath: input.storagePath,
      sourceFileName: input.sourceFileName.normalize("NFC"),
      byteSize: input.byteSize,
    },
    select: {
      id: true,
      agentId: true,
      exam: true,
      subject: true,
      sourceLanguage: true,
      processingStatus: true,
    },
  });

  return json(201, { registered: true, document });
}
