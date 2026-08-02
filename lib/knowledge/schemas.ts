import { z } from "zod";
import { DATASETS, DIFFICULTIES } from "@/lib/n8n/constants";
import type { KnowledgeUnitRow } from "@/lib/supabase/types";

// Strict structured-output schemas the AI provider's JSON must satisfy
// during knowledge extraction (Workflow 4). Math and verbal videos produce
// different shapes — never mix them — but both map down onto the same
// knowledge_units table via the mapper functions below.

const datasetSchema = z.enum(DATASETS);
const difficultySchema = z.enum(DIFFICULTIES);

export const mathKnowledgeSchema = z.object({
  dataset: datasetSchema,
  knowledgeType: z.string().min(1),
  topic: z.string().min(1),
  subtopic: z.string().min(1),
  title: z.string().min(1),
  explanation: z.string().min(1),
  formula: z.string(),
  variables: z.record(z.string(), z.unknown()),
  normalMethod: z.object({
    steps: z.array(z.string()).min(1),
    reasoning: z.array(z.string()),
    estimatedTimeSeconds: z.number().nonnegative(),
  }),
  fastestMethod: z.object({
    steps: z.array(z.string()).min(1),
    reasoning: z.array(z.string()),
    estimatedTimeSeconds: z.number().nonnegative(),
    validWhen: z.array(z.string()),
    invalidWhen: z.array(z.string()),
  }),
  alternativeMethod: z.object({
    steps: z.array(z.string()),
    reasoning: z.array(z.string()),
  }),
  verificationMethod: z.string(),
  commonMistakes: z.array(z.string()),
  examTraps: z.array(z.string()),
  difficulty: difficultySchema,
  confidenceScore: z.number().min(0).max(100),
});
export type MathKnowledgeExtraction = z.infer<typeof mathKnowledgeSchema>;

export const verbalKnowledgeSchema = z.object({
  dataset: datasetSchema,
  knowledgeType: z.string().min(1),
  topic: z.string().min(1),
  subtopic: z.string().min(1),
  title: z.string().min(1),
  explanation: z.string().min(1),
  importantVocabulary: z.array(z.string()),
  relationshipPattern: z.string(),
  contextClues: z.array(z.string()),
  normalMethod: z.object({
    steps: z.array(z.string()).min(1),
    reasoning: z.array(z.string()),
  }),
  fastestMethod: z.object({
    steps: z.array(z.string()).min(1),
    reasoning: z.array(z.string()),
    validWhen: z.array(z.string()),
    invalidWhen: z.array(z.string()),
  }),
  eliminationMethod: z.array(z.string()),
  correctAnswerLogic: z.string(),
  wrongAnswerPatterns: z.array(z.string()),
  commonMistakes: z.array(z.string()),
  examTraps: z.array(z.string()),
  difficulty: difficultySchema,
  confidenceScore: z.number().min(0).max(100),
});
export type VerbalKnowledgeExtraction = z.infer<typeof verbalKnowledgeSchema>;

type NewKnowledgeUnitRow = Omit<
  KnowledgeUnitRow,
  "id" | "source_video_id" | "created_at" | "updated_at" | "is_indexed" | "review_status"
>;

export function mapMathExtractionToRow(input: MathKnowledgeExtraction): NewKnowledgeUnitRow {
  return {
    dataset: input.dataset,
    language: "en",
    subject: "math",
    topic: input.topic,
    subtopic: input.subtopic || null,
    knowledge_type: input.knowledgeType,
    title: input.title,
    explanation: input.explanation,
    structured_steps: input.normalMethod.steps,
    formula: input.formula || null,
    variables: input.variables,
    normal_method: input.normalMethod,
    fastest_method: input.fastestMethod,
    alternative_method: input.alternativeMethod,
    when_to_use: input.fastestMethod.validWhen.join("; ") || null,
    limitations: input.fastestMethod.invalidWhen.join("; ") || null,
    common_mistakes: input.commonMistakes,
    exam_traps: input.examTraps,
    example_summary: input.verificationMethod || null,
    difficulty: input.difficulty,
    confidence_score: input.confidenceScore,
    source_timestamp_start: null,
    source_timestamp_end: null,
  };
}

export function mapVerbalExtractionToRow(input: VerbalKnowledgeExtraction): NewKnowledgeUnitRow {
  return {
    dataset: input.dataset,
    language: "ar",
    subject: "verbal",
    topic: input.topic,
    subtopic: input.subtopic || null,
    knowledge_type: input.knowledgeType,
    title: input.title,
    explanation: input.explanation,
    structured_steps: input.normalMethod.steps,
    formula: null,
    variables: {
      importantVocabulary: input.importantVocabulary,
      relationshipPattern: input.relationshipPattern,
      contextClues: input.contextClues,
    },
    normal_method: input.normalMethod,
    fastest_method: input.fastestMethod,
    alternative_method: {
      eliminationMethod: input.eliminationMethod,
      correctAnswerLogic: input.correctAnswerLogic,
      wrongAnswerPatterns: input.wrongAnswerPatterns,
    },
    when_to_use: input.fastestMethod.validWhen.join("; ") || null,
    limitations: input.fastestMethod.invalidWhen.join("; ") || null,
    common_mistakes: input.commonMistakes,
    exam_traps: input.examTraps,
    example_summary: null,
    difficulty: input.difficulty,
    confidence_score: input.confidenceScore,
    source_timestamp_start: null,
    source_timestamp_end: null,
  };
}
