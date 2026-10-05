"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUp, ArrowRight, Check, Mail, Rss, AtSign } from "lucide-react";
import { Logo } from "@/components/logo";

const COLUMNS = [
  { title: "Product", links: [["Trend radar", "/dashboard"], ["Studio", "/studio"], ["Library", "/library"], ["Pricing", "/#pricing"]] },
  { title: "Create", links: [["Community formats", "/community"], ["New forge", "/studio?new=1"], ["Export", "/checkout"]] },
  { title: "Company", links: [["About", "/about"], ["How it works", "/#how"], ["Privacy", "/privacy"], ["Terms", "/terms"]] },
] as const;

export function LandingFooter() {
  const [email, setEmail] = useState("");
  const [joined, setJoined] = useState(false);
  const [error, setError] = useState("");

  return (
    <footer className="relative overflow-hidden border-t border-line bg-surface">
      <div className="mx-auto max-w-6xl px-5 pb-8 pt-16">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,2fr)]">
          {/* Brand + newsletter */}
          <div>
            <Logo />
            <p className="mt-4 max-w-sm text-sm text-muted">Spot what&apos;s rising. Forge content for every platform. Ship before everyone else.</p>

            <p className="mt-8 text-sm font-medium">The weekly trend digest</p>
            <p className="mb-3 text-xs text-muted">Top 5 rising topics, every Monday. No spam.</p>
            {joined ? (
              <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2 rounded-xl border border-success/30 bg-success/10 px-3 py-2.5 text-sm text-success">
                <Check className="h-4 w-4" /> You&apos;re on the list.
              </motion.p>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setError("");
                  const res = await fetch("/api/newsletter", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email }),
                  }).catch(() => null);
                  const data = await res?.json().catch(() => ({}));
                  if (res?.ok) setJoined(true);
                  else setError(data?.error || "Something went wrong. Try again.");
                }}
                className="flex max-w-sm items-center gap-2 rounded-xl border border-line bg-elevated p-1.5 focus-within:border-violet"
              >
                <Mail className="ml-2 h-4 w-4 shrink-0 text-muted" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@email.com"
                  className="h-9 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
                />
                <button type="submit" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-violet text-white transition hover:bg-cyan active:scale-95" aria-label="Subscribe">
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            )}
            {error && !joined && (
              <p className="mt-2 text-xs text-danger">{error}</p>
            )}
          </div>

          {/* Links */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {COLUMNS.map((c) => (
              <div key={c.title}>
                <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-muted">{c.title}</p>
                <ul className="space-y-2.5 text-sm">
                  {c.links.map(([label, href]) => (
                    <li key={label}>
                      <Link href={href} className="group inline-flex items-center gap-1 text-fg/80 transition hover:text-violet">
                        {label}
                        <ArrowRight className="h-3 w-3 -translate-x-1 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-line pt-6 text-xs text-muted sm:flex-row">
          <span className="flex items-center gap-2">
            <span className="relative grid place-items-center">
              <span className="absolute h-2.5 w-2.5 animate-ping rounded-full bg-success/40" />
              <span className="h-1.5 w-1.5 rounded-full bg-success" />
            </span>
            Trend radar live · refreshes hourly
          </span>
          <span>© 2026 TrendForgely. Sparking your creative momentum.</span>
          <div className="flex items-center gap-2">
            {[{ I: AtSign, l: "Social" }, { I: Rss, l: "RSS" }, { I: Mail, l: "Email" }].map(({ I, l }) => (
              <span key={l} title={l} className="grid h-8 w-8 place-items-center rounded-lg border border-line bg-elevated text-muted">
                <I className="h-3.5 w-3.5" />
              </span>
            ))}
            <button
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="group ml-2 grid h-8 w-8 place-items-center rounded-lg bg-fg text-white transition hover:bg-violet"
              aria-label="Back to top"
            >
              <ArrowUp className="h-3.5 w-3.5 transition group-hover:-translate-y-0.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Giant outlined wordmark */}
      <div aria-hidden className="pointer-events-none select-none overflow-hidden">
        <motion.p
          initial={{ y: "40%" }}
          whileInView={{ y: "18%" }}
          viewport={{ once: true }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
          className="whitespace-nowrap text-center font-display text-[18vw] font-bold leading-none tracking-tighter text-transparent [-webkit-text-stroke:1.5px_hsl(var(--line))]"
        >
          trendforgely
        </motion.p>
      </div>
    </footer>
  );
}
