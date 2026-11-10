// Simple in-memory sliding-window rate limiter, keyed by client IP.
// Protects free AI quotas from abuse. Per server instance; swap for Redis/Upstash
// (or Supabase) when running several instances in production.

import { NextResponse } from "next/server";

const hits = new Map<string, number[]>();

export type Limit = { name: string; max: number; windowMs: number };

export const LIMITS = {
  text: { name: "text", max: 20, windowMs: 60 * 60 * 1000 },
  image: { name: "image", max: 30, windowMs: 60 * 60 * 1000 },
  insights: { name: "insights", max: 60, windowMs: 60 * 60 * 1000 },
  checkout: { name: "checkout", max: 10, windowMs: 60 * 60 * 1000 },
  publicTrends: { name: "public-trends", max: 60, windowMs: 60 * 1000 },
  trendImage: { name: "trend-image", max: 30, windowMs: 60 * 1000 },
} satisfies Record<string, Limit>;

function clientIp(req: Request) {
  const fwd = req.headers.get("x-forwarded-for");
  return fwd?.split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
}

/** Returns a 429 response if the caller is over the limit, otherwise null. */
export function rateLimit(req: Request, limit: Limit): NextResponse | null {
  const key = `${limit.name}:${clientIp(req)}`;
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < limit.windowMs);

  if (recent.length >= limit.max) {
    const retryAfter = Math.ceil((limit.windowMs - (now - recent[0])) / 1000);
    const mins = Math.max(1, Math.ceil(retryAfter / 60));
    return NextResponse.json(
      { error: `You've hit the free limit for now. Try again in about ${mins} minute${mins === 1 ? "" : "s"}.` },
      { status: 429, headers: { "Retry-After": String(retryAfter) } }
    );
  }

  recent.push(now);
  hits.set(key, recent);

  // Keep memory bounded.
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (!v.some((t) => now - t < limit.windowMs)) hits.delete(k);
  }
  return null;
}
