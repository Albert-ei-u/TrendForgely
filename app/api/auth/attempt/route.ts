import { NextResponse } from "next/server";
import { recordAuditEvent } from "@/lib/audit";

// Public endpoint: the login/signup pages report each email-link request so the
// super admin can see attempts, including ones that never complete.
const hits = new Map<string, { n: number; at: number }>();
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}$/;

export async function POST(req: Request) {
  // Best-effort per-instance throttle: 10 reports per IP per minute.
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const h = hits.get(ip);
  if (h && now - h.at < 60_000) {
    if (++h.n > 10) return NextResponse.json({ ok: false }, { status: 429 });
  } else hits.set(ip, { n: 1, at: now });
  if (hits.size > 5000) hits.clear();

  const body = await req.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase().slice(0, 255) : "";
  const source = body?.source === "signup" ? "signup" : "login";
  const ok = body?.ok === true;
  const error = typeof body?.error === "string" ? body.error.slice(0, 200) : undefined;
  if (!email) return NextResponse.json({ ok: false }, { status: 400 });

  await recordAuditEvent({
    action: ok ? "auth.link_requested" : "auth.link_failed",
    entityType: "email",
    entityId: email,
    metadata: { email, source, validFormat: EMAIL.test(email), ip, ...(error ? { error } : {}) },
  }).catch(() => {});
  return NextResponse.json({ ok: true });
}
