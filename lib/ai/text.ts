// Free-tier text generation. Provider is picked by AI_TEXT_PROVIDER (openrouter | mock).
// OpenRouter's free router selects an available zero-cost model for each request.

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export type TextOptions = {
  maxTokens?: number;
  temperature?: number;
  json?: boolean;
};

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

async function openrouter(messages: ChatMessage[], opts: TextOptions): Promise<string> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new Error("OPENROUTER_API_KEY is not set");

  // Keep a configurable model for testing, but default to OpenRouter's free router.
  const models = [
    process.env.OPENROUTER_MODEL || "openrouter/free",
    process.env.OPENROUTER_FALLBACK_MODEL || "openrouter/free",
  ];

  let lastError = "";
  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const res = await fetch(OPENROUTER_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
          ...(process.env.NEXT_PUBLIC_SITE_URL ? { "HTTP-Referer": process.env.NEXT_PUBLIC_SITE_URL } : {}),
          "X-Title": "TrendForgely",
        },
        body: JSON.stringify({
          model,
          messages,
          max_tokens: opts.maxTokens ?? 1024,
          temperature: opts.temperature ?? 0.8,
          ...(opts.json ? { response_format: { type: "json_object" } } : {}),
        }),
      });

      if (res.ok) {
        const data = await res.json();
        return data.choices?.[0]?.message?.content ?? "";
      }

      lastError = `${model}: ${res.status} ${await res.text()}`;
      if (res.status === 429 || res.status >= 500) {
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
        continue;
      }
      break; // other errors (bad model name, etc.) -> next model
    }
  }
  throw new Error(`Text generation failed. ${lastError}`);
}

function mock(messages: ChatMessage[], opts: TextOptions): string {
  const prompt = messages[messages.length - 1]?.content ?? "";
  if (opts.json) return JSON.stringify({ text: `Mock output for: ${prompt.slice(0, 80)}` });
  return `Mock output for: ${prompt.slice(0, 200)}`;
}

export async function generateText(messages: ChatMessage[], opts: TextOptions = {}): Promise<string> {
  const provider = process.env.AI_TEXT_PROVIDER || (process.env.OPENROUTER_API_KEY ? "openrouter" : "mock");
  if (provider === "openrouter") return openrouter(messages, opts);
  return mock(messages, opts);
}

export async function generateJSON<T>(messages: ChatMessage[], opts: TextOptions = {}): Promise<T> {
  const raw = await generateText(messages, { ...opts, json: true });
  try {
    return JSON.parse(raw) as T;
  } catch {
    const match = raw.match(/\{[\s\S]*\}/);
    if (match) return JSON.parse(match[0]) as T;
    throw new Error("Model did not return valid JSON");
  }
}
