// Embedding provider client, configured with AI_API_KEY + EMBEDDING_MODEL.
// Must match the vector dimension declared in
// supabase/migrations/20260728000000_taqadum_knowledge_base.sql
// (knowledge_embeddings.embedding is vector(1536), matching OpenAI's
// text-embedding-3-small). If you switch EMBEDDING_MODEL to a model with a
// different output size, migrate that column's dimension too.
export const EXPECTED_EMBEDDING_DIMENSION = 1536;

export class EmbeddingProviderError extends Error {
  constructor(
    message: string,
    public readonly cause?: unknown,
  ) {
    super(message);
    this.name = "EmbeddingProviderError";
  }
}

export async function createEmbedding(text: string): Promise<number[]> {
  const apiKey = process.env.AI_API_KEY;
  const model = process.env.EMBEDDING_MODEL;
  if (!apiKey || !model) {
    throw new EmbeddingProviderError("AI_API_KEY or EMBEDDING_MODEL is not configured");
  }
  const baseUrl = process.env.EMBEDDING_API_BASE_URL || process.env.AI_API_BASE_URL || "https://api.openai.com/v1";

  let res: Response;
  try {
    res = await fetch(`${baseUrl}/embeddings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ model, input: text }),
    });
  } catch (error) {
    throw new EmbeddingProviderError("Failed to reach embedding provider", error);
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new EmbeddingProviderError(`Embedding request failed (${res.status}): ${errText.slice(0, 500)}`);
  }

  const data = (await res.json()) as { data?: Array<{ embedding?: number[] }> };
  const vector = data.data?.[0]?.embedding;
  if (!Array.isArray(vector) || vector.length === 0) {
    throw new EmbeddingProviderError("Embedding provider returned no vector");
  }

  if (vector.length !== EXPECTED_EMBEDDING_DIMENSION) {
    console.warn(
      `[embeddings] Model "${model}" returned a ${vector.length}-dim vector, ` +
        `but knowledge_embeddings.embedding is declared as vector(${EXPECTED_EMBEDDING_DIMENSION}). ` +
        "Update the migration's column dimension to match.",
    );
  }

  return vector;
}
