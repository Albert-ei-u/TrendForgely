import { NextResponse } from "next/server";
import { getGlobalTrends, getHitVideos, getLocalTrends, searchTrends } from "@/lib/trends/fetch";
import { REGIONS } from "@/lib/trends/regions";
import { LIMITS, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

// GET /api/trends?region=US&q=optional
export async function GET(req: Request) {
  const limited = rateLimit(req, LIMITS.publicTrends);
  if (limited) return limited;

  const url = new URL(req.url);
  // Default region: user's pick, else hosting geo header (Vercel), else US.
  const code = (url.searchParams.get("region") || req.headers.get("x-vercel-ip-country") || "US").toUpperCase();
  const region = REGIONS.find((r) => r.code === code) ?? REGIONS.find((r) => r.code === "US")!;
  const q = url.searchParams.get("q");

  try {
    if (q) {
      return NextResponse.json({ region, search: await searchTrends(q, region.code), global: [], local: [] });
    }
    const [global, local, videos] = await Promise.all([
      getGlobalTrends(region.code),
      getLocalTrends(region.name, region.code),
      getHitVideos(region.code),
    ]);
    return NextResponse.json({
      region,
      global,
      local,
      videos,
      sources: {
        googleTrends: global.some((t) => t.kind === "search"),
        youtube: Boolean(process.env.YOUTUBE_API_KEY),
      },
    });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
