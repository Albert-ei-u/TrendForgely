import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/supabase/authorization";
import { createAdminClient } from "@/lib/supabase/admin";
import { recordAuditEvent } from "@/lib/audit";
import type { AppRole } from "@/types/database";

export const runtime = "nodejs";

const VALID_PLANS = new Set(["free", "pro", "studio"]);
const VALID_ROLES = new Set<AppRole>(["user", "admin", "super_admin"]);

export async function PATCH(req: Request) {
  const { response, user: actor, role: actorRole } = await requireAdmin();
  if (response || !actor) return response!;

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "SUPABASE_SERVICE_ROLE_KEY is required for admin actions." }, { status: 503 });
  }

  try {
    const body = await req.json();
    const userId = typeof body.userId === "string" ? body.userId.trim() : "";
    if (!userId) return NextResponse.json({ error: "userId is required." }, { status: 400 });

    const { data: target, error: targetErr } = await admin
      .from("users")
      .select("id, email, role, subscription_tier")
      .eq("id", userId)
      .maybeSingle();

    if (targetErr || !target) {
      
      return NextResponse.json({ error: "Target user not found." }, { status: 404 });
    }

    const updates: { role?: AppRole; subscription_tier?: "free" | "pro" | "studio" } = {};
    const changes: Record<string, unknown> = { targetEmail: target.email };

    // 1. Role change (super_admin only)
    if (body.role !== undefined && body.role !== target.role) {
      if (actorRole !== "super_admin") {
        return NextResponse.json({ error: "Only a super admin can change account roles." }, { status: 403 });
      }
      if (!VALID_ROLES.has(body.role)) {
        return NextResponse.json({ error: "Invalid role." }, { status: 400 });
      }
      if (userId === actor.id && body.role !== "super_admin") {
        return NextResponse.json({ error: "You cannot demote your own super admin account." }, { status: 400 });
      }
      updates.role = body.role;
      changes.previousRole = target.role;
      changes.newRole = body.role;
    }

    // 2. Subscription plan change (admin or super_admin)
    if (body.plan !== undefined && body.plan !== target.subscription_tier) {
      if (!VALID_PLANS.has(body.plan)) {
        return NextResponse.json({ error: "Invalid subscription tier." }, { status: 400 });
      }
      updates.subscription_tier = body.plan;
      changes.previousPlan = target.subscription_tier;
      changes.newPlan = body.plan;
    }

    if (Object.keys(updates).length > 0) {
      const { error: updateErr } = await admin.from("users").update(updates).eq("id", userId);
      if (updateErr) return NextResponse.json({ error: updateErr.message }, { status: 400 });
    }

    // 3. Credits adjustment or exact balance override
    let nextBalance: number | undefined;
    if (typeof body.creditsDelta === "number" || typeof body.creditsBalance === "number") {
      const { data: creditRow } = await admin.from("credits").select("balance").eq("user_id", userId).maybeSingle();
      const currentBalance = creditRow?.balance ?? 0;

      if (typeof body.creditsBalance === "number") {
        nextBalance = Math.max(0, Math.floor(body.creditsBalance));
      } else if (typeof body.creditsDelta === "number") {
        nextBalance = Math.max(0, currentBalance + Math.floor(body.creditsDelta));
      }

      if (nextBalance !== undefined && nextBalance !== currentBalance) {
        const { error: creditErr } = await admin
          .from("credits")
          .upsert({ user_id: userId, balance: nextBalance }, { onConflict: "user_id" });
        if (creditErr) return NextResponse.json({ error: creditErr.message }, { status: 400 });
        changes.previousCredits = currentBalance;
        changes.newCredits = nextBalance;
      }
    }

    await recordAuditEvent({
      actorId: actor.id,
      action: "admin.user_updated",
      entityType: "user",
      entityId: userId,
      metadata: changes,
    }).catch(() => {});

    return NextResponse.json({
      ok: true,
      user: {
        id: userId,
        role: updates.role ?? target.role,
        subscription_tier: updates.subscription_tier ?? target.subscription_tier,
        credits: nextBalance,
      },
    });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
