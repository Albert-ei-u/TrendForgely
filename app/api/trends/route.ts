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
  const requestedRegion = url.searchParams.get("region");
  const code = (requestedRegion || req.headers.get("x-vercel-ip-country") || "US").toUpperCase();
  const region = REGIONS.find((r) => r.code === code) ?? REGIONS.find((r) => r.code === "US")!;
  const q = url.searchParams.get("q");
  // Only CDN-cache explicit region requests. Requests relying on the visitor's
  // geo header must remain private to avoid serving one country's data to another.
  const cacheControl = requestedRegion
    ? "public, s-maxage=300, stale-while-revalidate=600"
    : "private, max-age=60";

  try {
    if (q) {
      return NextResponse.json(
        { region, search: await searchTrends(q, region.code), global: [], local: [] },
        { headers: { "Cache-Control": cacheControl } }
      );
    }
    const [global, local, videos] = await Promise.all([
      getGlobalTrends(region.code),
      getLocalTrends(region.name, region.code),
      getHitVideos(region.code),
    ]);
    return NextResponse.json(
      {
        region,
        global,
        local,
        videos,
        sources: {
          googleTrends: global.some((t) => t.kind === "search"),
          youtube: Boolean(process.env.YOUTUBE_API_KEY),
        },
      },
      { headers: { "Cache-Control": cacheControl } }
    );
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
