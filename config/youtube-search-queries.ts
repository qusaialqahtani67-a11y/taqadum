import type { Dataset } from "@/lib/n8n/constants";

// Centralized YouTube search-query configuration for video discovery.
// This is the single place to add/remove queries per dataset — the
// discovery endpoint (/api/internal/youtube/search) and the n8n discovery
// workflow never hardcode queries themselves. To expand a dataset, append
// to its array below; no other file needs to change.
//
// NOTE: placed at `config/` (not `src/config/` from the original brief)
// because this project has no `src/` directory — everything lives at the
// repo root with the `@/*` path alias pointing there. Import as
// `@/config/youtube-search-queries`.

export interface SearchQueryConfig {
  query: string;
  /** Optional hint used to pre-fill `primary_topic` before classification runs. */
  topicHint?: string;
}

export const YOUTUBE_SEARCH_QUERIES: Record<Dataset, SearchQueryConfig[]> = {
  english_verbal: [
    { query: "GAT verbal preparation" },
    { query: "Saudi GAT verbal questions" },
    { query: "General Aptitude Test verbal" },
    { query: "verbal analogy GAT", topicHint: "analogy" },
    { query: "GAT sentence completion", topicHint: "sentence_completion" },
    { query: "GAT reading comprehension", topicHint: "reading_comprehension" },
    { query: "aptitude verbal reasoning" },
    { query: "verbal mock examination" },
    { query: "verbal exam shortcuts" },
    { query: "GAT contextual error", topicHint: "contextual_usage" },
    { query: "GAT vocabulary practice" },
  ],
  english_math: [
    { query: "GAT quantitative preparation" },
    { query: "Saudi GAT math" },
    { query: "General Aptitude Test quantitative" },
    { query: "GAT algebra", topicHint: "algebra" },
    { query: "GAT arithmetic", topicHint: "arithmetic" },
    { query: "GAT geometry", topicHint: "geometry" },
    { query: "GAT percentages", topicHint: "percentages" },
    { query: "GAT ratios", topicHint: "ratios" },
    { query: "quantitative comparison", topicHint: "comparison" },
    { query: "aptitude math shortcuts" },
    { query: "quantitative mock examination" },
    { query: "GAT data analysis", topicHint: "data_analysis" },
  ],
  arabic_verbal: [
    { query: "القدرات اللفظي" },
    { query: "تأسيس قدرات لفظي" },
    { query: "شرح التناظر اللفظي", topicHint: "analogy" },
    { query: "إكمال الجمل قدرات", topicHint: "sentence_completion" },
    { query: "الخطأ السياقي", topicHint: "contextual_error" },
    { query: "استيعاب المقروء", topicHint: "reading_comprehension" },
    { query: "تجميعات قدرات لفظي" },
    { query: "طرق الحل السريع لفظي" },
    { query: "اختبار تجريبي قدرات لفظي" },
  ],
  arabic_math: [
    { query: "القدرات الكمي" },
    { query: "تأسيس قدرات كمي" },
    { query: "شرح قدرات رياضيات" },
    { query: "الجبر في القدرات", topicHint: "algebra" },
    { query: "الهندسة في القدرات", topicHint: "geometry" },
    { query: "النسب والتناسب قدرات", topicHint: "ratios" },
    { query: "النسبة المئوية قدرات", topicHint: "percentages" },
    { query: "المقارنة الكمية", topicHint: "comparison" },
    { query: "المسائل اللفظية قدرات" },
    { query: "طرق الحل السريع كمي" },
    { query: "اختبار تجريبي قدرات كمي" },
  ],
};

export function getSearchQueriesForDataset(dataset: Dataset): SearchQueryConfig[] {
  return YOUTUBE_SEARCH_QUERIES[dataset];
}
