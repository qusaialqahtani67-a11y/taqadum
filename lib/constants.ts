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
  {
    code: "saat_ar",
    slug: "saat-ar",
    name: "SAAT Arabic",
    nameAr: "التحصيلي - عربي",
    locale: "ar" as const,
    direction: "rtl" as const,
  },
  {
    code: "saat_en",
    slug: "saat-en",
    name: "SAAT English",
    nameAr: "التحصيلي - إنجليزي",
    locale: "en" as const,
    direction: "ltr" as const,
  },
] as const;
export type TrackCode = (typeof TRACKS)[number]["code"];
export type TrackSlug = (typeof TRACKS)[number]["slug"];

export const SECTIONS = [
  "verbal",
  "quantitative",
  "physics",
  "mathematics",
  "biology",
  "chemistry",
] as const;
export type SectionCode = (typeof SECTIONS)[number];

/** Which sections belong to which track — GAT is verbal/quantitative, SAAT is the four science subjects. */
export const TRACK_SECTIONS: Record<TrackCode, readonly SectionCode[]> = {
  gat_ar: ["verbal", "quantitative"],
  gat_en: ["verbal", "quantitative"],
  saat_ar: ["physics", "mathematics", "biology", "chemistry"],
  saat_en: ["physics", "mathematics", "biology", "chemistry"],
};

export const TOPICS: Record<SectionCode, Partial<Record<TrackCode, readonly string[]>>> = {
  verbal: {
    gat_ar: ["analogy", "sentence_completion", "contextual_error", "reading_comprehension"],
    gat_en: ["analogy", "sentence_completion", "contextual_usage", "reading_comprehension"],
  },
  quantitative: {
    gat_ar: ["arithmetic", "algebra", "geometry", "comparison", "data_analysis"],
    gat_en: ["arithmetic", "algebra", "geometry", "comparison", "data_analysis"],
  },
  physics: {
    saat_ar: ["mechanics", "energy_and_work", "electricity_and_magnetism", "waves_and_optics", "modern_physics"],
    saat_en: ["mechanics", "energy_and_work", "electricity_and_magnetism", "waves_and_optics", "modern_physics"],
  },
  mathematics: {
    saat_ar: ["algebra", "geometry", "calculus", "statistics_and_probability", "trigonometry"],
    saat_en: ["algebra", "geometry", "calculus", "statistics_and_probability", "trigonometry"],
  },
  biology: {
    saat_ar: ["cell_biology", "genetics", "human_physiology", "ecology", "evolution"],
    saat_en: ["cell_biology", "genetics", "human_physiology", "ecology", "evolution"],
  },
  chemistry: {
    saat_ar: ["atomic_structure", "chemical_bonding", "stoichiometry", "acids_and_bases", "organic_chemistry"],
    saat_en: ["atomic_structure", "chemical_bonding", "stoichiometry", "acids_and_bases", "organic_chemistry"],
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
