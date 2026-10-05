// Real-momentum trend sources.
// - Google Trends daily RSS: what people search for, with approximate volume. No key.
// - YouTube Data API v3 "mostPopular": hit videos per country with views/likes. Free key.

import type { Trend } from "./fetch";

function decode(s: string) {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

function tag(xml: string, name: string) {
  const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
  return m ? decode(m[1]) : "";
}

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** "200K+" / "10000+" / "2M+" → number */
function parseTraffic(s: string) {
  const m = s.replace(/,/g, "").match(/([\d.]+)\s*([KkMm])?/);
  if (!m) return undefined;
  const n = parseFloat(m[1]);
  const mult = m[2]?.toLowerCase() === "m" ? 1e6 : m[2]?.toLowerCase() === "k" ? 1e3 : 1;
  return Math.round(n * mult);
}

/** Google Trends daily trending searches for a country. Returns [] if unsupported (e.g. RW). */
export async function googleTrends(geo: string, limit = 20): Promise<Trend[]> {
  try {
    const res = await fetch(`https://trends.google.com/trending/rss?geo=${encodeURIComponent(geo)}`, {
      headers: { "User-Agent": "Mozilla/5.0 TrendForgely" },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return [];
    const xml = await res.text();
    return xml
      .split("<item>")
      .slice(1, limit + 1)
      .map((item) => {
        const title = tag(item, "title");
        const news = item.split("<ht:news_item>")[1] ?? "";
        const newsTitle = tag(news, "ht:news_item_title");
        const picture = tag(item, "ht:picture");
        return {
          id: `g${hash(geo + title)}`,
          title: title.replace(/^\w/, (c) => c.toUpperCase()),
          summary: newsTitle,
          category: "Search",
          source: tag(news, "ht:news_item_source") || "Google Trends",
          url: tag(news, "ht:news_item_url") || `https://trends.google.com/trending?geo=${geo}`,
          publishedAt: new Date(tag(item, "pubDate") || Date.now()).toISOString(),
          imageUrl: picture || tag(news, "ht:news_item_picture"),
          kind: "search" as const,
          searches: parseTraffic(tag(item, "ht:approx_traffic")),
        };
      })
      .filter((t) => t.title);
  } catch {
    return [];
  }
}

// YouTube category ids → readable names (the common ones).
const YT_CATS: Record<string, string> = {
  "1": "Film", "2": "Autos", "10": "Music", "15": "Pets", "17": "Sports", "19": "Travel", "20": "Gaming",
  "22": "People", "23": "Comedy", "24": "Entertainment", "25": "News", "26": "How-to", "27": "Education", "28": "Tech",
};

type YtItem = {
  id: string;
  snippet: {
    title: string;
    description: string;
    channelTitle: string;
    publishedAt: string;
    categoryId: string;
    thumbnails: Record<string, { url: string }>;
  };
  statistics: { viewCount?: string; likeCount?: string; commentCount?: string };
};

/** YouTube most-popular videos for a country. Needs YOUTUBE_API_KEY (free). */
export async function youtubePopular(region: string, limit = 12): Promise<Trend[]> {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return [];
  const url =
    `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&chart=mostPopular` +
    `&regionCode=${encodeURIComponent(region)}&maxResults=${limit}&key=${key}`;
  try {
    let res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(15000) });
    // Some regions aren't supported; fall back to US so the section isn't empty.
    if (!res.ok && region !== "US") res = await fetch(url.replace(`regionCode=${region}`, "regionCode=US"), { cache: "no-store" });
    if (!res.ok) return [];
    const json = (await res.json()) as { items?: YtItem[] };
    return (json.items ?? []).map((v) => {
      const t = v.snippet.thumbnails;
      return {
        id: `y${v.id}`,
        title: v.snippet.title,
        summary: v.snippet.description.split("\n")[0].slice(0, 180),
        category: YT_CATS[v.snippet.categoryId] ?? "Video",
        source: "YouTube",
        channel: v.snippet.channelTitle,
        url: `https://www.youtube.com/watch?v=${v.id}`,
        publishedAt: v.snippet.publishedAt,
        imageUrl: (t.maxres ?? t.high ?? t.medium ?? t.default)?.url ?? "",
        kind: "video" as const,
        views: Number(v.statistics.viewCount ?? 0),
        likes: Number(v.statistics.likeCount ?? 0),
        comments: Number(v.statistics.commentCount ?? 0),
      };
    });
  } catch {
    return [];
  }
}
