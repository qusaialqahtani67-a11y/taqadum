import type { KnowledgeUnitRow } from "@/lib/supabase/types";

function joinIfArray(value: unknown): string | null {
  if (Array.isArray(value) && value.length > 0) return value.map(String).join("; ");
  return null;
}

/** Builds a single clean text blob to embed — the same shape for math and verbal units. */
export function buildEmbeddingText(unit: KnowledgeUnitRow): string {
  const lines: string[] = [
    `Topic: ${unit.topic}${unit.subtopic ? ` > ${unit.subtopic}` : ""}`,
    `Knowledge type: ${unit.knowledge_type}`,
    `Title: ${unit.title}`,
    `Explanation: ${unit.explanation}`,
  ];

  if (unit.formula) lines.push(`Formula: ${unit.formula}`);
  if (unit.when_to_use) lines.push(`When the fastest method applies: ${unit.when_to_use}`);
  if (unit.limitations) lines.push(`When the fastest method does not apply: ${unit.limitations}`);

  const mistakes = joinIfArray(unit.common_mistakes);
  if (mistakes) lines.push(`Common mistakes: ${mistakes}`);

  const traps = joinIfArray(unit.exam_traps);
  if (traps) lines.push(`Exam traps: ${traps}`);

  if (unit.example_summary) lines.push(`Verification / example: ${unit.example_summary}`);

  return lines.join("\n");
}
