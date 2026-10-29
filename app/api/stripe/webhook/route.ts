import { NextResponse } from "next/server";
import { stripe, verifyWebhook } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

// Credits granted per one-time plan.
const CREDITS: Record<string, number> = { single: 1, pack: 5 };

type Session = {
  id: string;
  mode: "payment" | "subscription";
  payment_status: string;
  amount_total: number | null;
  currency: string | null;
  subscription: string | null;
  metadata: { planId?: string; projectId?: string; userId?: string };
};

type Subscription = {
  
  id: string;
  status: string;
  cancel_at_period_end: boolean;
  current_period_start?: number;
  current_period_end?: number;
  items?: { data: { current_period_start?: number; current_period_end?: number }[] };
  metadata: { userId?: string; planId?: string };
};

const iso = (s?: number) => new Date((s ?? Date.now() / 1000) * 1000).toISOString();
const subStatus = (s: string) =>
  (["active", "trialing", "past_due"].includes(s) ? s : "cancelled") as "active" | "trialing" | "past_due" | "cancelled";

/**
 * Stripe → TrendForgely. Records purchases, grants export credits and keeps
 * subscriptions in sync. Set the endpoint in Stripe to /api/stripe/webhook with events:
 * checkout.session.completed, customer.subscription.updated, customer.subscription.deleted.
 */
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const admin = createAdminClient();
  if (!secret || !admin) return NextResponse.json({ error: "Webhook not configured" }, { status: 503 });

  const payload = await req.text();
  if (!verifyWebhook(payload, req.headers.get("stripe-signature"), secret)) {
    return NextResponse.json({ error: "Bad signature" }, { status: 400 });
  }
  const event = JSON.parse(payload) as { type: string; data: { object: unknown } };

  try {
    if (event.type === "checkout.session.completed") {
      const s = event.data.object as Session;
      const { userId, planId, projectId } = s.metadata ?? {};
      if (!userId || !planId || s.payment_status !== "paid") return NextResponse.json({ ok: true, skipped: true });

      // Idempotent: Stripe may deliver the same event twice.
      const { error: dup } = await admin.from("purchases").insert({
        user_id: userId,
        plan_id: planId as "single" | "pack" | "pro" | "studio",
        stripe_session_id: s.id,
        amount_cents: s.amount_total ?? 0,
        currency: s.currency ?? "usd",
        project_id: projectId || null,
      });
      if (dup?.code === "23505") return NextResponse.json({ ok: true, duplicate: true });
      if (dup) throw dup;

      if (CREDITS[planId]) {
        const { data: row } = await admin.from("credits").select("balance").eq("user_id", userId).maybeSingle();
        await admin.from("credits").upsert({ user_id: userId, balance: (row?.balance ?? 0) + CREDITS[planId] });
      }

      if (s.mode === "subscription" && s.subscription) {
        const sub = (await stripe(`/subscriptions/${s.subscription}`)) as Subscription;
        await upsertSubscription(admin, sub, userId, planId);
      }
    }

    if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
      const sub = event.data.object as Subscription;
      if (sub.metadata?.userId) await upsertSubscription(admin, sub, sub.metadata.userId, sub.metadata.planId ?? "pro");
    }

    return NextResponse.json({ ok: true });
  } catch (e) {
    // 500 makes Stripe retry later.
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

async function upsertSubscription(admin: NonNullable<ReturnType<typeof createAdminClient>>, sub: Subscription, userId: string, planId: string) {
  const item = sub.items?.data?.[0];
  const status = subStatus(sub.status);
  await admin.from("subscriptions").upsert(
    {
      user_id: userId,
      stripe_subscription_id: sub.id,
      plan_id: planId,
      status,
      current_period_start: iso(sub.current_period_start ?? item?.current_period_start),
      current_period_end: iso(sub.current_period_end ?? item?.current_period_end),
      cancel_at_period_end: sub.cancel_at_period_end,
    },
    { onConflict: "stripe_subscription_id" }
  );
  await admin
    .from("users")
    .update({ subscription_tier: status === "cancelled" ? "free" : planId === "studio" ? "studio" : "pro" })
    .eq("id", userId);
}
