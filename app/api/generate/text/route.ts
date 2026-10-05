import { NextResponse } from "next/server";
import { LIMITS, rateLimit } from "@/lib/rate-limit";
import { generateText } from "@/lib/ai/text";
import { contentPrompt, PLATFORMS, type Platform } from "@/lib/ai/prompts";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const limited = rateLimit(req, LIMITS.text);
  if (limited) return limited;

  try {
    const { topic, platforms, tone, instructions } = await req.json();

    if (!topic || !Array.isArray(platforms) || platforms.length === 0) {
      return NextResponse.json({ error: "topic and platforms are required" }, { status: 400 });
    }

    const valid = platforms.filter((p: string): p is Platform => p in PLATFORMS);

    // Generate every platform in parallel; one failure doesn't break the others.
    const results = await Promise.all(
      valid.map(async (platform) => {
        try {
          const text = await generateText(
            contentPrompt({ topic, platform, tone: tone || "Professional", instructions }),
            { maxTokens: 1200 }
          );
          return { platform, label: PLATFORMS[platform].label, maxChars: PLATFORMS[platform].maxChars, text };
        } catch (e) {
          return { platform, label: PLATFORMS[platform].label, maxChars: PLATFORMS[platform].maxChars, error: (e as Error).message };
        }
      })
    );

    return NextResponse.json({ results });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
