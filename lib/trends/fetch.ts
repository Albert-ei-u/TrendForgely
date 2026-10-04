// Free trend sources: Google News RSS (no key) + Reddit public JSON (no key).
// Results are cached in memory for 1 hour ("Updated every hour").

import { generateJSON } from "@/lib/ai/text";

export type Trend = {
  id: string;
  title: string;
  summary: string;
  category: string;
  source: string;
  url: string;
  publishedAt: string;
  imageUrl: string;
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

async function cached(key: string, fn: () => Promise<Trend[]>) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.data;
  const data = await fn();
  if (data.length) cache.set(key, { at: Date.now(), data });
  return data;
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
  if (!missing.length || !process.env.GROQ_API_KEY) return trends;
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
    const social = await reddit(6);
    const all = [...perTopic.flat(), ...social.slice(0, 2)];
    return addSummaries(all.slice(0, 16));
  });
}

export async function getLocalTrends(place: string, country = "US"): Promise<Trend[]> {
  return cached(`local:${place}:${country}`, async () => {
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
