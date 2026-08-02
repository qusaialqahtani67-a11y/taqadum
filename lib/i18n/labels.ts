import type { Locale } from "@/lib/i18n/config";
import type { SectionCode, Difficulty } from "@/lib/constants";

const SECTION_NAMES: Record<SectionCode, Record<Locale, string>> = {
  verbal: { ar: "اللفظي", en: "Verbal" },
  quantitative: { ar: "الكمي", en: "Quantitative" },
};

const TOPIC_NAMES: Record<string, Record<Locale, string>> = {
  analogy: { ar: "التناظر اللفظي", en: "Analogy" },
  sentence_completion: { ar: "إكمال الجمل", en: "Sentence Completion" },
  contextual_error: { ar: "الخطأ السياقي", en: "Contextual Error" },
  contextual_usage: { ar: "الاستخدام السياقي", en: "Contextual Usage" },
  reading_comprehension: { ar: "استيعاب المقروء", en: "Reading Comprehension" },
  arithmetic: { ar: "الحساب", en: "Arithmetic" },
  algebra: { ar: "الجبر", en: "Algebra" },
  geometry: { ar: "الهندسة", en: "Geometry" },
  comparison: { ar: "المقارنات", en: "Comparison" },
  data_analysis: { ar: "تحليل البيانات", en: "Data Analysis" },
};

const DIFFICULTY_NAMES: Record<Difficulty, Record<Locale, string>> = {
  easy: { ar: "سهل", en: "Easy" },
  medium: { ar: "متوسط", en: "Medium" },
  hard: { ar: "صعب", en: "Hard" },
};

export function sectionName(code: string, locale: Locale): string {
  return SECTION_NAMES[code as SectionCode]?.[locale] ?? code;
}

export function topicName(code: string, locale: Locale): string {
  return TOPIC_NAMES[code]?.[locale] ?? code;
}

export function difficultyName(code: string, locale: Locale): string {
  return DIFFICULTY_NAMES[code as Difficulty]?.[locale] ?? code;
}
