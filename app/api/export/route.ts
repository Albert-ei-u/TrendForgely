import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { recordAuditEvent } from "@/lib/audit";

export const runtime = "nodejs";

/**
 * Unlock a project's clean files. Spends one export credit (or uses an active
 * subscription) inside the database, so it can't be faked from the browser.
 * 402 = no credits/subscription → show the plans.
 */
export async function POST(req: Request) {
  if (!isSupabaseConfigured) return NextResponse.json({ error: "Accounts are not configured" }, { status: 503 });

  const { projectId } = await req.json().catch(() => ({}));
  if (!projectId) return NextResponse.json({ error: "projectId is required" }, { status: 400 });

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Please sign in to export." }, { status: 401 });

  const { data, error } = await supabase.rpc("export_project", { p_project: projectId });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  if (!data) return NextResponse.json({ error: "No export credits left." }, { status: 402 });

  const { data: credits } = await supabase.from("credits").select("balance").maybeSingle();
  await recordAuditEvent({ actorId: auth.user.id, action: "project.exported", entityType: "project", entityId: String(projectId) }).catch(() => {});
  return NextResponse.json({ ok: true, credits: credits?.balance ?? 0 });
}
