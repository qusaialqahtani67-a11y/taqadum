import { DATASET_LANGUAGE, type Dataset } from "@/lib/n8n/constants";

// Deterministic keyword/heuristic signals per dataset. Kept intentionally
// simple and inspectable — this is the cheap first pass that runs on every
// discovered video. Only borderline scores get escalated to the AI
// classifier (see /api/internal/videos/classify), which keeps YouTube
// discovery fast and avoids paying for an AI call on every result.
const DATASET_KEYWORDS: Record<Dataset, string[]> = {
  english_verbal: [
    "gat verbal",
    "verbal reasoning",
    "verbal analogy",
    "sentence completion",
    "reading comprehension",
    "general aptitude test",
    "aptitude verbal",
    "qiyas verbal",
  ],
  english_math: [
    "gat math",
    "gat quantitative",
    "quantitative aptitude",
    "quantitative comparison",
    "gat algebra",
    "gat geometry",
    "gat percentages",
    "gat ratios",
    "aptitude math shortcuts",
  ],
  arabic_verbal: [
    "القدرات اللفظي",
    "قدرات لفظي",
    "التناظر اللفظي",
    "استيعاب المقروء",
    "إكمال الجمل",
    "الخطأ السياقي",
    "تجميعات قدرات لفظي",
  ],
  arabic_math: [
    "القدرات الكمي",
    "قدرات كمي",
    "قدرات رياضيات",
    "الجبر في القدرات",
    "الهندسة في القدرات",
    "النسبة المئوية قدرات",
    "المقارنة الكمية",
    "النسب والتناسب",
  ],
};

const ARABIC_SCRIPT_RE = /[؀-ۿ]/;

export interface RelevanceInput {
  dataset: Dataset;
  title: string;
  description: string;
  durationSeconds: number | null;
  hasCaptions: boolean;
}

export interface RelevanceResult {
  score: number;
  reasons: string[];
  /** Scores in this band are cheap-to-classify but not confident either way — escalate to AI. */
  isUncertain: boolean;
}

const UNCERTAIN_BAND: [number, number] = [40, 75];

export function scoreRelevance(input: RelevanceInput): RelevanceResult {
  const reasons: string[] = [];
  let score = 0;

  const haystack = `${input.title} ${input.description}`.toLowerCase();
  const keywords = DATASET_KEYWORDS[input.dataset];
  const matches = keywords.filter((keyword) => haystack.includes(keyword.toLowerCase()));
  score += Math.min(matches.length, 5) * 12;
  if (matches.length > 0) {
    reasons.push(`Matched ${matches.length} dataset keyword(s): ${matches.join(", ")}`);
  } else {
    reasons.push("No dataset keywords matched in title/description");
  }

  const expectedLanguage = DATASET_LANGUAGE[input.dataset];
  const looksArabic = ARABIC_SCRIPT_RE.test(haystack);
  if (expectedLanguage === "ar" && looksArabic) {
    score += 20;
    reasons.push("Arabic script detected, matches dataset language");
  } else if (expectedLanguage === "en" && !looksArabic) {
    score += 20;
    reasons.push("Latin script only, matches dataset language");
  } else if (expectedLanguage === "ar" && !looksArabic) {
    score -= 35;
    reasons.push("Dataset expects Arabic but no Arabic script detected");
  } else {
    score -= 35;
    reasons.push("Dataset expects English but Arabic script detected");
  }

  if (input.hasCaptions) {
    score += 15;
    reasons.push("Captions are available");
  } else {
    reasons.push("No captions reported by the API");
  }

  if (input.durationSeconds != null) {
    if (input.durationSeconds < 60) {
      score -= 25;
      reasons.push("Under 60 seconds — unlikely to contain a full lesson");
    } else if (input.durationSeconds > 60 * 90) {
      score -= 5;
      reasons.push("Over 90 minutes — long-form content, review recommended");
    } else {
      score += 10;
      reasons.push("Duration is in the typical lesson range");
    }
  }

  score = Math.max(0, Math.min(100, Math.round(score)));
  const isUncertain = score >= UNCERTAIN_BAND[0] && score <= UNCERTAIN_BAND[1];

  return { score, reasons, isUncertain };
}
