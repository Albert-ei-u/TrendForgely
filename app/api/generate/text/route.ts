import { NextResponse } from "next/server";
import { LIMITS, rateLimit } from "@/lib/rate-limit";
import { generateText } from "@/lib/ai/text";
import { contentPrompt, PLATFORMS, type Platform } from "@/lib/ai/prompts";
import { getAuthContext } from "@/lib/supabase/auth";
import { recordAuditEvent } from "@/lib/audit";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const { user } = await getAuthContext();
  if (!user) return NextResponse.json({ error: "Please sign in to generate content." }, { status: 401 });

  const limited = rateLimit(req, LIMITS.text);
  if (limited) return limited;

  try {
    const { topic, platforms, tone, instructions } = await req.json();

    if (typeof topic !== "string" || !topic.trim() || topic.length > 500 || !Array.isArray(platforms) || platforms.length === 0) {
      return NextResponse.json({ error: "topic and platforms are required" }, { status: 400 });
    }

    const valid = platforms.filter((p: string): p is Platform => p in PLATFORMS);
    if (!valid.length || valid.length > 8) return NextResponse.json({ error: "Choose valid platforms." }, { status: 400 });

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

    await recordAuditEvent({
      actorId: user.id,
      action: "content.generated",
      entityType: "content",
      metadata: { platforms: valid, topicLength: topic.trim().length },
    }).catch(() => {});
    return NextResponse.json({ results });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
