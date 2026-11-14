import { NextResponse } from "next/server";
import { analyzeNicheData, type NicheData } from "@/lib/trends/niche";
import { generateJSON } from "@/lib/ai/text";
import { rateLimit } from "@/lib/rate-limit";
import { getAuthContext } from "@/lib/supabase/auth";
import { recordAuditEvent } from "@/lib/audit";

export const runtime = "nodejs";
export const maxDuration = 60;

export type StrategyReport = {
  summary: string;
  hooks: { pattern: string; example: string; why: string }[];
  formats: { name: string; why: string }[];
  audienceWants: string[];
  gaps: string[];
  ideas: { title: string; angle: string; format: string }[];
};

const fmt = (n: number) => new Intl.NumberFormat("en", { notation: "compact" }).format(n);

/** AI reads the numbers + titles + comments and explains the strategies behind them. */
async function strategy(data: NicheData): Promise<StrategyReport | null> {
  if (!process.env.OPENROUTER_API_KEY || !data.videos.length) return null;
  const list = data.videos
    .slice(0, 20)
    .map(
      (v, i) =>
        `${i + 1}. "${v.title}" — ${fmt(v.views)} views, ${(v.engagement * 100).toFixed(1)}% engagement, ` +
        `${Math.round(v.durationSec / 60)} min, ${v.breakout ? `${v.breakout.toFixed(1)}× channel size` : "subs hidden"}`
    )
    .join("\n");
  const s = data.stats;
  const facts =
    `Median views ${fmt(s.medianViews)}. Best length: ${s.bestLength ?? "n/a"}. Best upload day: ${s.bestDay ?? "n/a"}. ` +
    `Shorts share ${(s.shortsShare * 100).toFixed(0)}%. Title features: ` +
    s.titleFeatures.map((f) => `${f.label} ${(f.share * 100).toFixed(0)}%`).join(", ") +
    `. Top tags: ${s.topTags.map((t) => t.tag).join(", ")}.`;
  const comments = data.comments.slice(0, 20).map((c) => `- ${c.text}`).join("\n");

  return generateJSON<StrategyReport>(
    [
      {
        role: "system",
        content:
          "You are a YouTube content strategist. Explain WHY content works using the data given. " +
          "Be specific and cite patterns from the titles and numbers. Never suggest copying a video; suggest original ideas. Reply in JSON only.",
      },
      {
        role: "user",
        content:
          `Niche: "${data.query}" (region ${data.region}, last ${data.days} days)\n\nTop videos:\n${list}\n\nStats: ${facts}\n\n` +
          `Viewer comments on the top videos:\n${comments || "(none)"}\n\n` +
          `Return JSON: {"summary": "2 sentences", "hooks": [{"pattern": "...", "example": "a title from the list", "why": "..."}] (3 items), ` +
          `"formats": [{"name": "...", "why": "..."}] (3), "audienceWants": ["..."] (3, from comments), ` +
          `"gaps": ["underserved angle"] (3), "ideas": [{"title": "original video title", "angle": "...", "format": "..."}] (3)}`,
      },
    ],
    { maxTokens: 1600, temperature: 0.5 }
  );
}

// GET /api/niche?q=home%20workouts&region=US&days=30
export async function GET(req: Request) {
  const { user } = await getAuthContext();
  if (!user) return NextResponse.json({ error: "Please sign in to analyze a niche." }, { status: 401 });

  const limited = rateLimit(req, { name: "niche", max: 15, windowMs: 60 * 60 * 1000 });
  if (limited) return limited;

  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 80);
  const region = (url.searchParams.get("region") ?? "US").toUpperCase().slice(0, 2);
  const days = [7, 30, 90].includes(Number(url.searchParams.get("days"))) ? Number(url.searchParams.get("days")) : 30;

  if (!q) return NextResponse.json({ error: "Enter a niche to analyze." }, { status: 400 });
  if (!process.env.YOUTUBE_API_KEY) {
    return NextResponse.json({ error: "Add a free YOUTUBE_API_KEY to .env.local to analyze niches.", needsKey: "youtube" }, { status: 503 });
  }

  try {
    const data = await analyzeNicheData(q, region, days);
    const report = await strategy(data).catch(() => null);
    await recordAuditEvent({ actorId: user.id, action: "niche.analyzed", entityType: "niche", metadata: { region, days, queryLength: q.length } }).catch(() => {});
    return NextResponse.json({ ...data, report, aiEnabled: Boolean(process.env.OPENROUTER_API_KEY) });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
