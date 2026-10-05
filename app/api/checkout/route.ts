import { NextResponse } from "next/server";
import { LIMITS, rateLimit } from "@/lib/rate-limit";
import { getPlan } from "@/lib/plans";
import { stripe } from "@/lib/stripe";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

// Create a Stripe Checkout session for a plan.
export async function POST(req: Request) {
  const limited = rateLimit(req, LIMITS.checkout);
  if (limited) return limited;

  try {
    const { planId, projectId, topic } = await req.json();
    const plan = getPlan(planId);
    if (!plan) return NextResponse.json({ error: "Unknown plan" }, { status: 400 });

    // With accounts on, payments are tied to the signed-in user so the webhook can grant credits.
    let userId = "";
    let email = "";
    if (isSupabaseConfigured) {
      const supabase = await createClient();
      const { data } = await supabase.auth.getUser();
      if (!data.user) return NextResponse.json({ error: "Please sign in to export." }, { status: 401 });
      userId = data.user.id;
      email = data.user.email ?? "";
    }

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
      "metadata[userId]": userId,
    });
    if (userId) body.set("client_reference_id", userId);
    if (email) body.set("customer_email", email);
    if (plan.interval) {
      body.set("line_items[0][price_data][recurring][interval]", plan.interval);
      body.set("subscription_data[metadata][userId]", userId);
      body.set("subscription_data[metadata][planId]", plan.id);
    }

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
