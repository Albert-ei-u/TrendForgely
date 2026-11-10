// Free trend card images. Pollinations' free tier rejects parallel requests,
// so we fetch one at a time, cache results, and fall back to a branded SVG.

import { LIMITS, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

const cache = new Map<string, { bytes: ArrayBuffer; type: string }>();
let queue: Promise<unknown> = Promise.resolve();

function enqueue<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => undefined);
  return run;
}

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

// Category glyphs: line icons on a 24px grid (same style as the app's icon set).
const ICONS: Record<string, string> = {
  Tech: '<rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>',
  Business: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  Science: '<circle cx="12" cy="12" r="2"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>',
  Health: '<path d="M3 12h4l2-4 4 8 2-4h6"/>',
  Entertainment: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9l5 3-5 3z"/>',
  Sports: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8M10 17h4"/>',
  World: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  Social: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 10h8"/>',
  "Local News": '<path d="M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  Search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
};
const DEFAULT_ICON = '<path d="M13 3L5 13h6l-1 8 8-10h-6z"/>';

function glyph(category: string, color: string) {
  return `<g transform="translate(272 132) scale(4)" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICONS[category] ?? DEFAULT_ICON}</g>`;
}

function placeholder(title: string, category: string) {
  // Solid tints in the light theme (blue / ink / orange), dotted texture, category icon.
  const tints = ["#E8EEFD", "#EEF0F3", "#FDEEE3"];
  const dots = ["#2563EB", "#0F0F10", "#F97316"];
  const i = hash(title) % tints.length;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
  <defs><pattern id="d" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.4" fill="${dots[i]}" opacity="0.18"/></pattern></defs>
  <rect width="640" height="360" fill="${tints[i]}"/>
  <rect width="640" height="360" fill="url(#d)"/>
  <circle cx="320" cy="180" r="78" fill="white" opacity="0.7"/>
  ${glyph(category, dots[i])}
</svg>`;
  return new Response(svg, { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=600" } });
}

async function fetchImage(title: string) {
  
  const prompt = `editorial illustration about ${title}, cinematic, warm tones, no text`;
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=640&height=360&nologo=true&seed=${hash(title) % 100000}`;
  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await fetch(url, { signal: AbortSignal.timeout(40000) }).catch(() => null);
    if (res?.ok && res.headers.get("content-type")?.startsWith("image/")) {
      return { bytes: await res.arrayBuffer(), type: res.headers.get("content-type")! };
    }
    await new Promise((r) => setTimeout(r, 3000));
  }
  return null;
}

export async function GET(req: Request) {
  const limited = rateLimit(req, LIMITS.trendImage);
  if (limited) return limited;

  const url = new URL(req.url);
  const title = (url.searchParams.get("title") || "").slice(0, 200);
  const category = url.searchParams.get("category") || "";
  if (!title) return placeholder("x", category);

  let img = cache.get(title);
  if (!img) {
    const fetched = await enqueue(() => fetchImage(title));
    if (!fetched) return placeholder(title, category);
    img = fetched;
    if (cache.size > 500) cache.delete(cache.keys().next().value!);
    cache.set(title, img);
  }
  return new Response(img.bytes, {
    headers: { "Content-Type": img.type, "Cache-Control": "public, max-age=86400" },
  });
}
