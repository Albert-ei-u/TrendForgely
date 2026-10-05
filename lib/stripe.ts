import "server-only";
import { createHmac, timingSafeEqual } from "crypto";

// Minimal Stripe client over the REST API (no SDK needed).
const STRIPE = "https://api.stripe.com/v1";

function key() {
  const k = process.env.STRIPE_SECRET_KEY;
  if (!k || !k.startsWith("sk_")) throw new Error("Stripe is not configured yet. Add STRIPE_SECRET_KEY (test mode) to .env.local.");
  return k;
}

export async function stripe(path: string, init?: { method?: string; body?: URLSearchParams }) {
  const res = await fetch(`${STRIPE}${path}`, {
    method: init?.method ?? "GET",
    headers: { Authorization: `Bearer ${key()}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: init?.body,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || `Stripe error ${res.status}`);
  return data;
}

/**
 * Verifies a webhook's Stripe-Signature header (v1 HMAC-SHA256 over "timestamp.payload").
 * Rejects events older than 5 minutes to stop replays.
 */
export function verifyWebhook(payload: string, header: string | null, secret: string) {
  if (!header) return false;
  const parts = Object.fromEntries(header.split(",").map((kv) => kv.split("=") as [string, string]));
  const t = Number(parts.t);
  const sigs = header.split(",").filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  if (!t || !sigs.length || Math.abs(Date.now() / 1000 - t) > 300) return false;
  const expected = createHmac("sha256", secret).update(`${t}.${payload}`).digest("hex");
  return sigs.some((s) => s.length === expected.length && timingSafeEqual(Buffer.from(s), Buffer.from(expected)));
}
