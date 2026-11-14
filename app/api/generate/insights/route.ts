import { NextResponse } from "next/server";
import { LIMITS, rateLimit } from "@/lib/rate-limit";
import { generateJSON } from "@/lib/ai/text";
import { viralScorePrompt } from "@/lib/ai/prompts";
import { getAuthContext } from "@/lib/supabase/auth";
import { recordAuditEvent } from "@/lib/audit";

export const runtime = "nodejs";

type Insights = { score: number; bestUploadTime: string; tags: string[] };

export async function POST(req: Request) {
  const { user } = await getAuthContext();
  if (!user) return NextResponse.json({ error: "Please sign in to generate insights." }, { status: 401 });

  const limited = rateLimit(req, LIMITS.insights);
  if (limited) return limited;

  try {
    const { topic } = await req.json();
    if (typeof topic !== "string" || !topic.trim() || topic.length > 500) return NextResponse.json({ error: "topic is required" }, { status: 400 });

    const data = await generateJSON<Insights>(viralScorePrompt(topic), { maxTokens: 200, temperature: 0.4 });
    await recordAuditEvent({ actorId: user.id, action: "insights.generated", entityType: "topic", metadata: { topicLength: topic.trim().length } }).catch(() => {});
    return NextResponse.json({
      score: Math.max(0, Math.min(100, Number(data.score) || 70)),
      bestUploadTime: data.bestUploadTime || "3 PM - 6 PM",
      tags: Array.isArray(data.tags) ? data.tags.slice(0, 5) : [],
    });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
