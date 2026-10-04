import { NextResponse } from "next/server";
import { getPlan } from "@/lib/plans";

export const runtime = "nodejs";

const STRIPE = "https://api.stripe.com/v1";

function key() {
  const k = process.env.STRIPE_SECRET_KEY;
  if (!k || !k.startsWith("sk_")) throw new Error("Stripe is not configured yet. Add STRIPE_SECRET_KEY (test mode) to .env.local.");
  return k;
}

async function stripe(path: string, init?: { method?: string; body?: URLSearchParams }) {
  const res = await fetch(`${STRIPE}${path}`, {
    method: init?.method ?? "GET",
    headers: { Authorization: `Bearer ${key()}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: init?.body,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || `Stripe error ${res.status}`);
  return data;
}

// Create a Stripe Checkout session for a plan.
export async function POST(req: Request) {
  try {
    const { planId, projectId, topic } = await req.json();
    const plan = getPlan(planId);
    if (!plan) return NextResponse.json({ error: "Unknown plan" }, { status: 400 });

    const origin = req.headers.get("origin") || new URL(req.url).origin;
    const body = new URLSearchParams({
      mode: plan.interval ? "subscription" : "payment",
      success_url: `${origin}/checkout?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/checkout?canceled=1`,
      "line_items[0][quantity]": "1",
      "line_items[0][price_data][currency]": "usd",
      "line_items[0][price_data][unit_amount]": String(plan.price * 100),
      "line_items[0][price_data][product_data][name]": `TrendForgely ${plan.name}`,
      "line_items[0][price_data][product_data][description]": topic ? `Export: ${String(topic).slice(0, 200)}` : plan.tagline,
      "metadata[planId]": plan.id,
      "metadata[projectId]": String(projectId ?? ""),
    });
    if (plan.interval) body.set("line_items[0][price_data][recurring][interval]", plan.interval);

    const session = await stripe("/checkout/sessions", { method: "POST", body });
    return NextResponse.json({ url: session.url });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

// Verify a finished session (called when Stripe redirects back).
export async function GET(req: Request) {
  try {
    const id = new URL(req.url).searchParams.get("session_id");
    if (!id) return NextResponse.json({ error: "session_id is required" }, { status: 400 });
    const s = await stripe(`/checkout/sessions/${encodeURIComponent(id)}`);
    const paid = s.payment_status === "paid" || s.payment_status === "no_payment_required";
    return NextResponse.json({ paid, planId: s.metadata?.planId, projectId: s.metadata?.projectId, email: s.customer_details?.email });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
