import type { Locale } from "@/lib/i18n/config";
import type { SectionCode, Difficulty } from "@/lib/constants";

const SECTION_NAMES: Record<SectionCode, Record<Locale, string>> = {
  verbal: { ar: "اللفظي", en: "Verbal" },
  quantitative: { ar: "الكمي", en: "Quantitative" },
  physics: { ar: "الفيزياء", en: "Physics" },
  mathematics: { ar: "الرياضيات", en: "Mathematics" },
  biology: { ar: "الأحياء", en: "Biology" },
  chemistry: { ar: "الكيمياء", en: "Chemistry" },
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
  // Physics (SAAT)
  mechanics: { ar: "الميكانيكا", en: "Mechanics" },
  energy_and_work: { ar: "الطاقة والشغل", en: "Energy and Work" },
  electricity_and_magnetism: { ar: "الكهرباء والمغناطيسية", en: "Electricity and Magnetism" },
  waves_and_optics: { ar: "الموجات والبصريات", en: "Waves and Optics" },
  modern_physics: { ar: "الفيزياء الحديثة", en: "Modern Physics" },
  // Mathematics (SAAT)
  calculus: { ar: "التفاضل والتكامل", en: "Calculus" },
  statistics_and_probability: { ar: "الإحصاء والاحتمالات", en: "Statistics and Probability" },
  trigonometry: { ar: "حساب المثلثات", en: "Trigonometry" },
  // Biology (SAAT)
  cell_biology: { ar: "علم الخلية", en: "Cell Biology" },
  genetics: { ar: "الوراثة", en: "Genetics" },
  human_physiology: { ar: "علم وظائف الأعضاء", en: "Human Physiology" },
  ecology: { ar: "علم البيئة", en: "Ecology" },
  evolution: { ar: "التطور", en: "Evolution" },
  // Chemistry (SAAT)
  atomic_structure: { ar: "التركيب الذري", en: "Atomic Structure" },
  chemical_bonding: { ar: "الروابط الكيميائية", en: "Chemical Bonding" },
  stoichiometry: { ar: "الحسابات الكيميائية", en: "Stoichiometry" },
  acids_and_bases: { ar: "الأحماض والقواعد", en: "Acids and Bases" },
  organic_chemistry: { ar: "الكيمياء العضوية", en: "Organic Chemistry" },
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
