import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { recordAuditEvent } from "@/lib/audit";

// Magic-link and Google sign-in land here with a one-time code.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next") || "/dashboard";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";

  if (code) {//receivable code from supabase auth callback
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      await recordAuditEvent({ action: "auth.sign_in_failed", entityType: "auth", metadata: { reason: error.message.slice(0, 200) } }).catch(() => {});
    } else {
      const { data } = await supabase.auth.getUser();
      await recordAuditEvent({ actorId: data.user?.id, action: "auth.signed_in", entityType: "user", entityId: data.user?.id }).catch(() => {});
      return NextResponse.redirect(new URL(safeNext, url.origin));
    }
  }

  if (!code) {
    const reason = url.searchParams.get("error_description") || url.searchParams.get("error") || "missing code";
    await recordAuditEvent({ action: "auth.sign_in_failed", entityType: "auth", metadata: { reason: reason.slice(0, 200) } }).catch(() => {});
  }
  return NextResponse.redirect(new URL("/login?error=link", url.origin));
}
