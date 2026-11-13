// Free trend sources: Google Trends (real search volume), YouTube most-popular
// (real views), Google News RSS and Reddit as fallbacks.
// Results are cached in memory for 1 hour ("Updated every hour").

import { generateJSON } from "@/lib/ai/text";
import { googleTrends, youtubePopular } from "./sources";

export type Trend = {
  id: string;
  title: string;
  summary: string;
  category: string;
  source: string;
  url: string;
  publishedAt: string;
  imageUrl: string;
  /** Where the signal comes from. */
  kind?: "search" | "video" | "news" | "social";
  /** Approximate searches (Google Trends). */
  searches?: number;
  /** YouTube stats. */
  views?: number;
  likes?: number;
  comments?: number;
  channel?: string;
};

const GN_TOPICS: Record<string, string> = {
  Tech: "TECHNOLOGY",
  Business: "BUSINESS",
  Science: "SCIENCE",
  Health: "HEALTH",
  Entertainment: "ENTERTAINMENT",
  Sports: "SPORTS",
  World: "WORLD",
};

const TTL = 60 * 60 * 1000;
const cache = new Map<string, { at: number; data: Trend[] }>();
const pending = new Map<string, Promise<Trend[]>>();

async function cached(key: string, fn: () => Promise<Trend[]>) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.data;

  // Deduplicate simultaneous requests for the same cold key. This prevents a
  // burst of visitors from issuing the same upstream API calls at once.
  const waiting = pending.get(key);
  if (waiting) return waiting;

  const request = fn()
    .then((data) => {
      if (data.length) cache.set(key, { at: Date.now(), data });
      return data;
    })
    .finally(() => pending.delete(key));
  pending.set(key, request);
  return request;
}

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

// Free generated image per trend, served through /api/trend-image (queued + cached).
export function trendImage(title: string, category = "") {
  return `/api/trend-image?title=${encodeURIComponent(title)}&category=${encodeURIComponent(category)}`;
}

async function googleNews(url: string, category: string, limit: number): Promise<Trend[]> {
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 TrendForgely" }, cache: "no-store" });
  if (!res.ok) return [];
  const xml = await res.text();
  const items = xml.split("<item>").slice(1, limit + 1);

  return items.map((item) => {
    const raw = tag(item, "title");
    const source = tag(item, "source") || raw.split(" - ").pop() || "News";
    const title = raw.replace(new RegExp(`\\s+-\\s+${source.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`), "");
    return {
      id: String(hash(raw)),
      title,
      summary: "",
      category,
      source,
      url: tag(item, "link"),
      publishedAt: new Date(tag(item, "pubDate") || Date.now()).toISOString(),
      imageUrl: trendImage(title, category),
    };
  });
}

/**
 * Rwanda-focused coverage. The publisher homepages are not RSS endpoints, so
 * Google News RSS is used as the transport and restricted to each publisher's
 * domain. This keeps the source link attached to the original article while
 * still working when a publisher changes its site layout.
 */
async function rwandaNews(limit = 8): Promise<Trend[]> {
  const queries = [
    "site:newtimes.co.rw",
    "site:rwandatoday.africa",
    "Rwanda Kigali",
  ];
  const perQuery = Math.max(2, Math.ceil(limit / queries.length));
  const items = (
    await Promise.all(
      queries.map((q) =>
        googleNews(
          `https://news.google.com/rss/search?q=${encodeURIComponent(`${q} when:2d`)}&${gnParams("RW")}`,
          "Rwanda",
          perQuery
        ).catch(() => [])
      )
    )
  ).flat();

  // A story can match both a publisher query and the general Rwanda query.
  const unique = new Map<string, Trend>();
  for (const item of items) unique.set(item.url || item.id, { ...item, kind: "news" });
  return [...unique.values()].slice(0, limit);
}

async function reddit(limit: number): Promise<Trend[]> {
  try {
    const res = await fetch(`https://www.reddit.com/r/popular/hot.json?limit=${limit}`, {
      headers: { "User-Agent": "TrendForgely/0.1" },
      cache: "no-store",
    });
    if (!res.ok) return [];
    const json = await res.json();
    return (json.data?.children ?? [])
      .map((c: { data: Record<string, unknown> }) => c.data)
      .filter((d: Record<string, unknown>) => !d.over_18 && !d.stickied)
      .map((d: Record<string, unknown>) => {
        const preview = (d.preview as { images?: { source?: { url?: string } }[] })?.images?.[0]?.source?.url;
        const title = String(d.title);
        return {
          id: `r${d.id}`,
          title,
          summary: String(d.selftext || "").slice(0, 160),
          category: "Social",
          source: `Reddit r/${d.subreddit}`,
          url: `https://reddit.com${d.permalink}`,
          publishedAt: new Date(Number(d.created_utc) * 1000).toISOString(),
          imageUrl: preview ? decode(preview) : trendImage(title, "Social"),
        };
      });
  } catch {
    return [];
  }
}

// One AI call rewrites headlines into short creator-friendly summaries. Optional; falls back silently.
async function addSummaries(trends: Trend[]): Promise<Trend[]> {
  const missing = trends.filter((t) => !t.summary);
  if (!missing.length || !process.env.OPENROUTER_API_KEY) return trends;
  try {
    const out = await generateJSON<{ items: { id: string; summary: string }[] }>(
      [
        { role: "system", content: "You summarize news for content creators. Reply in JSON only." },
        {
          role: "user",
          content:
            "For each headline, write a 1-sentence summary (max 25 words) explaining why it's trending.\n" +
            `Return {"items":[{"id":"...","summary":"..."}]}\n\n` +
            missing.map((t) => `${t.id}: ${t.title}`).join("\n"),
        },
      ],
      { maxTokens: 2000, temperature: 0.4 }
    );
    const map = new Map(out.items?.map((i) => [String(i.id), i.summary]));
    return trends.map((t) => ({ ...t, summary: t.summary || map.get(t.id) || "" }));
  } catch {
    return trends;
  }
}

function gnParams(country: string) {
  const c = country.toUpperCase();
  return `hl=en-${c}&gl=${c}&ceid=${c}:en`;
}

export async function getGlobalTrends(country = "US"): Promise<Trend[]> {
  return cached(`global:${country}`, async () => {
    const perTopic = await Promise.all(
      Object.entries(GN_TOPICS).map(([cat, topic]) =>
        googleNews(
          `https://news.google.com/rss/headlines/section/topic/${topic}?${gnParams(country)}`,
          cat,
          2
        ).catch(() => [])
      )
    );
    const news = perTopic.flat().map((t) => ({ ...t, kind: "news" as const }));
    const [searches, social] = await Promise.all([googleTrends(country, 12), reddit(6)]);
    const withImages = searches.map((t) => ({ ...t, imageUrl: t.imageUrl || trendImage(t.title, "Search") }));

    const rwanda = country === "RW" ? await rwandaNews(8) : [];

    // Real search momentum first (biggest volume), then news for breadth.
    // Countries Google Trends doesn't cover (e.g. Rwanda) get news only.
    const all = withImages.length
      ? [...withImages.sort((a, b) => (b.searches ?? 0) - (a.searches ?? 0)).slice(0, 10), ...rwanda, ...news.slice(0, 6)]
      : [...rwanda, ...news, ...social.slice(0, 2).map((t) => ({ ...t, kind: "social" as const }))];
    return addSummaries(all.slice(0, 16));
  });
}

/** Hit videos right now (YouTube most popular). Empty without YOUTUBE_API_KEY. */
export async function getHitVideos(country = "US"): Promise<Trend[]> {
  if (!process.env.YOUTUBE_API_KEY) return [];
  return cached(`videos:${country}`, () => youtubePopular(country, 12));
}

export async function getLocalTrends(place: string, country = "US"): Promise<Trend[]> {
  return cached(`local:${place}:${country}`, async () => {
    if (country === "RW") {
      return addSummaries(await rwandaNews(10));
    }
    const items = await googleNews(
      `https://news.google.com/rss/search?q=${encodeURIComponent(place)}+when:1d&${gnParams(country)}`,
      "Local News",
      6
    ).catch(() => []);
    return addSummaries(items);
  });
}

export async function searchTrends(q: string, country = "US"): Promise<Trend[]> {
  return cached(`search:${q}:${country}`, async () => {
    const items = await googleNews(
      `https://news.google.com/rss/search?q=${encodeURIComponent(q)}+when:7d&${gnParams(country)}`,
      "Search",
      12
    ).catch(() => []);
    return addSummaries(items);
  });
}
