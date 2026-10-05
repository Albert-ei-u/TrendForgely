import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { LIMITS, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

// Footer "weekly trend digest" signup.
export async function POST(req: Request) {
  const limited = rateLimit(req, LIMITS.checkout);
  if (limited) return limited;

  const { email, region } = await req.json().catch(() => ({}));
  if (typeof email !== "string" || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 254) {
    return NextResponse.json({ error: "Please enter a valid email." }, { status: 400 });
  }

  const admin = createAdminClient();
  if (!admin) return NextResponse.json({ error: "Signups open soon — please check back." }, { status: 503 });

  const { error } = await admin
    .from("newsletter_subscribers")
    .upsert({ email: email.toLowerCase().trim(), region: typeof region === "string" ? region : null, unsubscribed_at: null }, { onConflict: "email" });
  if (error) return NextResponse.json({ error: "Couldn't save your email. Try again." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
