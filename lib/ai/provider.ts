import { z } from "zod";

// Generic OpenAI-compatible chat-completions client, configured entirely
// through AI_API_KEY / AI_MODEL (as required by the project brief). If your
// provider isn't OpenAI, point AI_API_BASE_URL at any OpenAI-compatible
// endpoint (most providers — Azure OpenAI, OpenRouter, local vLLM, etc. —
// implement this same /chat/completions contract).

export class AIProviderError extends Error {
  constructor(
    message: string,
    public readonly cause?: unknown,
  ) {
    super(message);
    this.name = "AIProviderError";
  }
}

interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

function getAiConfig() {
  const apiKey = process.env.AI_API_KEY;
  const model = process.env.AI_MODEL;
  if (!apiKey || !model) {
    throw new AIProviderError("AI_API_KEY or AI_MODEL is not configured");
  }
  const baseUrl = process.env.AI_API_BASE_URL || "https://api.openai.com/v1";
  return { apiKey, model, baseUrl };
}

async function callChatCompletion(
  messages: ChatMessage[],
  options: { temperature?: number; jsonMode?: boolean } = {},
): Promise<string> {
  const { apiKey, model, baseUrl } = getAiConfig();

  let res: Response;
  try {
    res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: options.temperature ?? 0.2,
        ...(options.jsonMode ? { response_format: { type: "json_object" } } : {}),
      }),
    });
  } catch (error) {
    throw new AIProviderError("Failed to reach AI provider", error);
  }

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new AIProviderError(`AI provider request failed (${res.status}): ${text.slice(0, 500)}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content;
  if (typeof content !== "string" || content.trim().length === 0) {
    throw new AIProviderError("AI provider returned an empty response");
  }
  return content;
}

function extractJsonObject(text: string): unknown {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = fenced ? fenced[1] : trimmed;
  return JSON.parse(candidate);
}

/**
 * Calls the AI provider and requires the response to satisfy `schema`.
 * On invalid/malformed JSON it retries exactly once with a repair prompt
 * that includes the validation error, per the project's "retry with a
 * repair prompt only once, then reject" rule. Never fabricates data to
 * make validation pass.
 */
export async function getStructuredJson<T>(schema: z.ZodType<T>, system: string, user: string): Promise<T> {
  const messages: ChatMessage[] = [
    { role: "system", content: system },
    { role: "user", content: user },
  ];

  const firstAttempt = await callChatCompletion(messages, { jsonMode: true });
  const firstParse = tryParseAgainstSchema(schema, firstAttempt);
  if (firstParse.ok) return firstParse.data;

  const repairMessages: ChatMessage[] = [
    ...messages,
    { role: "assistant", content: firstAttempt },
    {
      role: "user",
      content:
        "Your previous response was not valid JSON matching the required schema. " +
        `Validation error: ${firstParse.error}. ` +
        "Return ONLY corrected JSON matching the schema exactly. Do not add commentary, " +
        "and do not invent facts that were not in the source material.",
    },
  ];

  const secondAttempt = await callChatCompletion(repairMessages, { jsonMode: true });
  const secondParse = tryParseAgainstSchema(schema, secondAttempt);
  if (secondParse.ok) return secondParse.data;

  throw new AIProviderError(`AI output failed schema validation after repair attempt: ${secondParse.error}`);
}

function tryParseAgainstSchema<T>(
  schema: z.ZodType<T>,
  raw: string,
): { ok: true; data: T } | { ok: false; error: string } {
  let json: unknown;
  try {
    json = extractJsonObject(raw);
  } catch {
    return { ok: false, error: "response was not valid JSON" };
  }

  const result = schema.safeParse(json);
  if (!result.success) {
    return { ok: false, error: result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
  }
  return { ok: true, data: result.data };
}
