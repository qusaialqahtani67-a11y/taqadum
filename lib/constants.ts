export const ROLES = ["student", "admin"] as const;
export type Role = (typeof ROLES)[number];

export const TRACKS = [
  {
    code: "gat_ar",
    slug: "gat-ar",
    name: "GAT Arabic",
    nameAr: "القدرات - عربي",
    locale: "ar" as const,
    direction: "rtl" as const,
  },
  {
    code: "gat_en",
    slug: "gat-en",
    name: "GAT English",
    nameAr: "القدرات - إنجليزي",
    locale: "en" as const,
    direction: "ltr" as const,
  },
] as const;
export type TrackCode = (typeof TRACKS)[number]["code"];
export type TrackSlug = (typeof TRACKS)[number]["slug"];

export const SECTIONS = ["verbal", "quantitative"] as const;
export type SectionCode = (typeof SECTIONS)[number];

export const TOPICS: Record<SectionCode, Record<TrackCode, readonly string[]>> = {
  verbal: {
    gat_ar: ["analogy", "sentence_completion", "contextual_error", "reading_comprehension"],
    gat_en: ["analogy", "sentence_completion", "contextual_usage", "reading_comprehension"],
  },
  quantitative: {
    gat_ar: ["arithmetic", "algebra", "geometry", "comparison", "data_analysis"],
    gat_en: ["arithmetic", "algebra", "geometry", "comparison", "data_analysis"],
  },
};

export const QUESTION_STATUSES = ["draft", "published", "archived"] as const;
export type QuestionStatus = (typeof QUESTION_STATUSES)[number];

export const DIFFICULTIES = ["easy", "medium", "hard"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const PRACTICE_MODES = ["practice", "mock_exam"] as const;
export type PracticeMode = (typeof PRACTICE_MODES)[number];

export const CHOICE_LABELS = ["A", "B", "C", "D"] as const;

/** A topic isn't flagged "weak" on the dashboard until the student has this many attempts in it. */
export const WEAK_TOPIC_MIN_ATTEMPTS = 5;

/** Mock exam blueprint per track — question counts are an approximation, adjustable later. */
export const MOCK_EXAM_BLUEPRINT = {
  verbalQuestionCount: 10,
  quantitativeQuestionCount: 10,
  durationMinutes: 30,
} as const;

export function getTrackByCode(code: string) {
  return TRACKS.find((t) => t.code === code);
}

export function getTrackBySlug(slug: string) {
  return TRACKS.find((t) => t.slug === slug);
}
