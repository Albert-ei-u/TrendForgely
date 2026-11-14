"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Loader2, Mail, Sparkles } from "lucide-react";
import { Logo } from "@/components/logo";
import { useAuth } from "@/components/auth-provider";
import { createClient } from "@/lib/supabase/client";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.98.66-2.23 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.11a6.6 6.6 0 0 1 0-4.22V7.05H2.18a11 11 0 0 0 0 9.9l3.66-2.84z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A10.6 10.6 0 0 0 12 1 11 11 0 0 0 2.18 7.05l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z" />
    </svg>
  );
}

function Signup() {
  const params = useSearchParams();
  const router = useRouter();
  const next = params.get("next") || "/dashboard";
  const { configured, user } = useAuth();
  const supabase = createClient();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [googleLoading, setGoogleLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (user) router.replace(next);
  }, [user, next, router]);

  const redirectTo = () => `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  const sendLink = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!supabase) return;
    setStatus("sending");
    setMessage("");
    const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo() } });
    fetch("/api/auth/attempt", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, source: "signup", ok: !error, error: error?.message }),
      keepalive: true,
    }).catch(() => {});
    if (error) {
      setStatus("idle");
      setMessage(error.message);
    } else {
      setStatus("sent");
    }
  };

  const continueWithGoogle = async () => {
    if (!supabase) return;
    setGoogleLoading(true);
    setMessage("");
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: redirectTo() } });
    if (error) {
      setGoogleLoading(false);
      setMessage(error.message);
    }
  };

  return (
    <main className="min-h-screen bg-surface px-6 py-6">
      <div className="mx-auto flex max-w-sm flex-col">
        <div className="flex items-center justify-between">
          <Logo />
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg"><ArrowLeft className="h-4 w-4" /> Home</Link>
        </div>

        <div className="mt-20">
          <h1 className="font-display text-3xl font-semibold tracking-tight">Create your account</h1>
          <p className="mt-2 text-sm text-muted">Save projects to the cloud, sync across devices, and keep your exports safe.</p>

          {!configured ? (
            <div className="mt-8 rounded-2xl border border-dashed border-line bg-elevated p-5 text-sm">
              <p className="font-medium">Accounts aren&apos;t switched on yet</p>
              <p className="mt-1 text-muted">Add your Supabase keys to <code className="rounded bg-surface px-1">.env.local</code> to enable account creation.</p>
              <Link href="/dashboard" className="mt-4 inline-flex items-center gap-1 font-medium text-violet">Continue without an account <ArrowRight className="h-4 w-4" /></Link>
            </div>
          ) : status === "sent" ? (
            <div className="mt-8 rounded-2xl border border-line bg-elevated p-6 text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-violet text-white"><Mail className="h-5 w-5" /></span>
              <p className="mt-4 font-display text-lg font-semibold">Check your inbox</p>
              <p className="mt-1 text-sm text-muted">We sent a sign-up link to <b className="text-fg">{email}</b>.</p>
              <button onClick={() => setStatus("idle")} className="mt-4 text-sm font-medium text-violet hover:underline">Use a different email</button>
            </div>
          ) : (
            <div className="mt-8 space-y-4">
              <button onClick={continueWithGoogle} disabled={googleLoading} className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-line bg-elevated text-sm font-medium transition hover:border-fg/30 hover:shadow-lift disabled:cursor-wait disabled:opacity-60">
                {googleLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <GoogleIcon />}
                {googleLoading ? "Connecting to Google…" : "Sign up with Google"}
              </button>
              <div className="flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-line" /> or with email <span className="h-px flex-1 bg-line" /></div>
              <form onSubmit={sendLink} className="space-y-3">
                <div className="flex h-11 items-center gap-2 rounded-xl border border-line bg-elevated px-3 focus-within:border-violet">
                  <Mail className="h-4 w-4 text-muted" />
                  <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@email.com" className="h-full flex-1 bg-transparent text-sm outline-none placeholder:text-muted" />
                </div>
                <button type="submit" disabled={status === "sending"} className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-violet text-sm font-medium text-white shadow-glow transition hover:bg-cyan disabled:opacity-60">
                  {status === "sending" ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Email me a sign-up link <ArrowRight className="h-4 w-4" /></>}
                </button>
              </form>
            </div>
          )}

          {message && <p className="mt-4 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">{message}</p>}
          <p className="mt-8 text-center text-sm text-muted">Already have an account? <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-medium text-violet hover:underline">Sign in</Link></p>
          <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-muted"><Check className="h-3.5 w-3.5" /> No password required</p>
          <p className="mt-6 text-center text-xs text-muted">By continuing you agree to our <Link href="/terms" className="underline">Terms</Link> and <Link href="/privacy" className="underline">Privacy Policy</Link>.</p>
        </div>
      </div>
    </main>
  );
}

export default function SignupPage() {
  return <Suspense><Signup /></Suspense>;
}
