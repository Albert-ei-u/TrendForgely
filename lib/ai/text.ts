// Free-tier text generation. Provider is picked by AI_TEXT_PROVIDER (groq | mock).
// Groq exposes an OpenAI-compatible API with free-tier access subject to limits.

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export type TextOptions = {
  maxTokens?: number;
  temperature?: number;
  json?: boolean;
};

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

async function groq(messages: ChatMessage[], opts: TextOptions): Promise<string> {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error("GROQ_API_KEY is not set");

  // Try the main model, then a smaller fallback if it's rate-limited or unavailable.
  const models = [
    process.env.GROQ_MODEL || "openai/gpt-oss-20b",
    process.env.GROQ_FALLBACK_MODEL || "openai/gpt-oss-120b",
  ];

  let lastError = "";
  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const res = await fetch(GROQ_URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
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
  const provider = process.env.AI_TEXT_PROVIDER || (process.env.GROQ_API_KEY ? "groq" : "mock");
  if (provider === "groq") return groq(messages, opts);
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
