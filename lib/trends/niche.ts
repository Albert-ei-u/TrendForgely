// Niche Intel: what's working in a specific field on YouTube, with the numbers
// needed to explain *why* (engagement, breakout vs channel size, length, timing).
// Uses the official YouTube Data API v3. Quota: search ≈100 units, everything else ≈1 each.

export type NicheVideo = {
  id: string;
  title: string;
  channel: string;
  channelId: string;
  thumbnail: string;
  url: string;
  publishedAt: string;
  durationSec: number;
  views: number;
  likes: number;
  comments: number;
  subscribers: number | null;
  tags: string[];
  /** (likes + comments) / views */
  engagement: number;
  /** views ÷ subscribers — >1 means it reached far beyond the channel's audience */
  breakout: number | null;
};

export type NicheStats = {
  count: number;
  medianViews: number;
  medianEngagement: number;
  lengthBuckets: { label: string; count: number; avgViews: number }[];
  bestLength: string | null;
  weekdays: { day: string; count: number; avgViews: number }[];
  bestDay: string | null;
  hours: { hour: number; count: number }[];
  bestHourUtc: number | null;
  titleFeatures: { label: string; share: number; avgViews: number }[];
  topTags: { tag: string; count: number }[];
  shortsShare: number;
};

export type NicheData = { query: string; region: string; days: number; videos: NicheVideo[]; stats: NicheStats; comments: { video: string; text: string; likes: number }[] };

const API = "https://www.googleapis.com/youtube/v3";

/** ISO-8601 duration (PT1H2M3S) → seconds */
function parseDuration(iso: string) {
  const m = iso.match(/P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return 0;
  return (+(m[1] ?? 0)) * 86400 + (+(m[2] ?? 0)) * 3600 + (+(m[3] ?? 0)) * 60 + +(m[4] ?? 0);
}

const median = (xs: number[]) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

async function yt<T>(path: string, params: Record<string, string>): Promise<T> {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) throw new Error("YOUTUBE_API_KEY is not set");
  const qs = new URLSearchParams({ ...params, key });
  const res = await fetch(`${API}/${path}?${qs}`, { cache: "no-store", signal: AbortSignal.timeout(20000) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || `YouTube error ${res.status}`);
  return data as T;
}

const cache = new Map<string, { at: number; data: NicheData }>();
const pending = new Map<string, Promise<NicheData>>();
const TTL = 6 * 60 * 60 * 1000;

export async function analyzeNicheData(query: string, region = "US", days = 30): Promise<NicheData> {
  const ck = `${query.toLowerCase()}|${region}|${days}`;
  const hit = cache.get(ck);
  if (hit && Date.now() - hit.at < TTL) return hit.data;
  const waiting = pending.get(ck);
  if (waiting) return waiting;

  const request = loadNicheData(query, region, days, ck);
  pending.set(ck, request);
  return request.finally(() => pending.delete(ck));
}

async function loadNicheData(query: string, region: string, days: number, ck: string): Promise<NicheData> {
  const after = new Date(Date.now() - days * 864e5).toISOString();
  const search = await yt<{ items: { id: { videoId: string } }[] }>("search", {
    part: "id",
    q: query,
    type: "video",
    order: "viewCount",
    publishedAfter: after,
    regionCode: region,
    maxResults: "25",
    safeSearch: "moderate",
  });
  const ids = search.items.map((i) => i.id.videoId).filter(Boolean);
  if (!ids.length) {
    const empty: NicheData = { query, region, days, videos: [], stats: computeStats([]), comments: [] };
    cache.set(ck, { at: Date.now(), data: empty });
    return empty;
  }

  type V = {
    id: string;
    snippet: { title: string; channelTitle: string; channelId: string; publishedAt: string; tags?: string[]; thumbnails: Record<string, { url: string }> };
    statistics: { viewCount?: string; likeCount?: string; commentCount?: string };
    contentDetails: { duration: string };
  };
  const vids = await yt<{ items: V[] }>("videos", { part: "snippet,statistics,contentDetails", id: ids.join(",") });

  const channelIds = Array.from(new Set(vids.items.map((v) => v.snippet.channelId)));
  const chans = await yt<{ items: { id: string; statistics: { subscriberCount?: string; hiddenSubscriberCount?: boolean } }[] }>("channels", {
    part: "statistics",
    id: channelIds.slice(0, 50).join(","),
  });
  const subs = new Map(chans.items.map((c) => [c.id, c.statistics.hiddenSubscriberCount ? null : Number(c.statistics.subscriberCount ?? 0)]));

  const videos: NicheVideo[] = vids.items.map((v) => {
    const views = Number(v.statistics.viewCount ?? 0);
    const likes = Number(v.statistics.likeCount ?? 0);
    const comments = Number(v.statistics.commentCount ?? 0);
    const s = subs.get(v.snippet.channelId) ?? null;
    const t = v.snippet.thumbnails;
    return {
      id: v.id,
      title: v.snippet.title,
      channel: v.snippet.channelTitle,
      channelId: v.snippet.channelId,
      thumbnail: (t.maxres ?? t.high ?? t.medium ?? t.default)?.url ?? "",
      url: `https://www.youtube.com/watch?v=${v.id}`,
      publishedAt: v.snippet.publishedAt,
      durationSec: parseDuration(v.contentDetails.duration),
      views,
      likes,
      comments,
      subscribers: s,
      tags: (v.snippet.tags ?? []).slice(0, 15),
      engagement: views ? (likes + comments) / views : 0,
      breakout: s && s > 0 ? views / s : null,
    };
  });
  videos.sort((a, b) => b.views - a.views);

  // What audiences say on the top 3 videos (comments may be disabled — ignore failures).
  const comments: NicheData["comments"] = [];
  for (const v of videos.slice(0, 3)) {
    try {
      const c = await yt<{ items: { snippet: { topLevelComment: { snippet: { textOriginal: string; likeCount: number } } } }[] }>("commentThreads", {
        part: "snippet",
        videoId: v.id,
        order: "relevance",
        maxResults: "10",
        textFormat: "plainText",
      });
      c.items.forEach((i) => comments.push({ video: v.title, text: i.snippet.topLevelComment.snippet.textOriginal.slice(0, 220), likes: i.snippet.topLevelComment.snippet.likeCount }));
    } catch {}
  }

  const data: NicheData = { query, region, days, videos, stats: computeStats(videos), comments };
  cache.set(ck, { at: Date.now(), data });
  return data;
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function computeStats(videos: NicheVideo[]): NicheStats {
  const buckets = [
    { label: "Short (<1 min)", min: 0, max: 61 },
    { label: "1–5 min", min: 61, max: 300 },
    { label: "5–10 min", min: 300, max: 600 },
    { label: "10–20 min", min: 600, max: 1200 },
    { label: "20+ min", min: 1200, max: Infinity },
  ];
  const lengthBuckets = buckets.map((b) => {
    const vs = videos.filter((v) => v.durationSec >= b.min && v.durationSec < b.max);
    return { label: b.label, count: vs.length, avgViews: Math.round(avg(vs.map((v) => v.views))) };
  });
  const bestLength = [...lengthBuckets].filter((b) => b.count >= 2).sort((a, b) => b.avgViews - a.avgViews)[0]?.label ?? null;

  const weekdays = DAYS.map((day, i) => {
    const vs = videos.filter((v) => new Date(v.publishedAt).getUTCDay() === i);
    return { day, count: vs.length, avgViews: Math.round(avg(vs.map((v) => v.views))) };
  });
  const bestDay = [...weekdays].filter((d) => d.count >= 2).sort((a, b) => b.avgViews - a.avgViews)[0]?.day ?? null;

  const hours = Array.from({ length: 24 }, (_, h) => ({ hour: h, count: videos.filter((v) => new Date(v.publishedAt).getUTCHours() === h).length }));
  const bestHourUtc = videos.length ? [...hours].sort((a, b) => b.count - a.count)[0].hour : null;

  const features: { label: string; test: (t: string) => boolean }[] = [
    { label: "Has a number", test: (t) => /\d/.test(t) },
    { label: "Asks a question", test: (t) => /\?/.test(t) },
    { label: "Uses CAPS words", test: (t) => /\b[A-Z]{3,}\b/.test(t) },
    { label: "“How to / guide”", test: (t) => /\b(how to|guide|tutorial|step)/i.test(t) },
    { label: "Personal (“I / my”)", test: (t) => /\b(i|my|i'm|me)\b/i.test(t) },
    { label: "Negative hook (mistakes, stop, never)", test: (t) => /\b(mistake|stop|never|don't|worst|avoid)/i.test(t) },
  ];
  const titleFeatures = features.map((f) => {
    const vs = videos.filter((v) => f.test(v.title));
    return { label: f.label, share: videos.length ? vs.length / videos.length : 0, avgViews: Math.round(avg(vs.map((v) => v.views))) };
  });

  const tagCount = new Map<string, number>();
  videos.forEach((v) => new Set(v.tags.map((t) => t.toLowerCase())).forEach((t) => tagCount.set(t, (tagCount.get(t) ?? 0) + 1)));
  const topTags = Array.from(tagCount.entries()).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([tag, count]) => ({ tag, count }));

  return {
    count: videos.length,
    medianViews: Math.round(median(videos.map((v) => v.views))),
    medianEngagement: median(videos.map((v) => v.engagement)),
    lengthBuckets,
    bestLength,
    weekdays,
    bestDay,
    hours,
    bestHourUtc,
    titleFeatures,
    topTags,
    shortsShare: videos.length ? videos.filter((v) => v.durationSec <= 60).length / videos.length : 0,
  };
}
