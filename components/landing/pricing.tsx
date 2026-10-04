"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Sparkles } from "lucide-react";
import { PLANS, type Plan } from "@/lib/plans";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/*
  Pricing with a "projects per month" slider. Each plan shows its real cost
  for that usage, and the cheapest one for you gets a "Best for you" tag.
*/

function monthlyCost(p: Plan, n: number) {
  if (n === 0) return 0;
  switch (p.id) {
    case "single":
      return p.price * n;
    case "pack":
      return Math.ceil(n / 5) * p.price;
    default:
      return p.price;
  }
}

function AnimatedNumber({ value }: { value: number }) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={value}
        initial={{ y: 12, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: -12, opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="inline-block tabular-nums"
      >
        {value}
      </motion.span>
    </AnimatePresence>
  );
}

export function Pricing() {
  const [n, setN] = useState(6);

  const best = useMemo(() => {
    // Studio is for teams; recommend among individual plans.
    const solo = PLANS.filter((p) => p.id !== "studio");
    return solo.reduce((a, b) => (monthlyCost(b, n) < monthlyCost(a, n) ? b : a)).id;
  }, [n]);

  return (
    <div>
      <div className="mb-12 text-center">
        <h2 className="font-display text-4xl font-semibold tracking-tight">Free to create. Pay to export.</h2>
        <p className="mt-3 text-muted">Generate and preview as much as you like. Only pay when you download.</p>
      </div>

      {/* Usage slider */}
      <div className="mx-auto mb-12 max-w-xl rounded-2xl border border-line bg-surface p-5">
        <div className="mb-3 flex items-baseline justify-between">
          <label htmlFor="usage" className="text-sm font-medium">How many projects do you export a month?</label>
          <span className="font-display text-2xl font-semibold text-violet">
            <AnimatedNumber value={n} />
            {n === 30 && "+"}
          </span>
        </div>
        <input
          id="usage"
          type="range"
          min={1}
          max={30}
          value={n}
          onChange={(e) => setN(Number(e.target.value))}
          className="w-full cursor-pointer accent-[hsl(var(--violet))]"
        />
        <div className="mt-1 flex justify-between text-[11px] text-muted">
          <span>1</span>
          <span>10</span>
          <span>20</span>
          <span>30+</span>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {PLANS.map((p) => {
          const isBest = p.id === best;
          const cost = monthlyCost(p, n);
          const per = cost / n;
          return (
            <motion.div key={p.id} layout className="relative">
              <div
                className={cn(
                  "flex h-full flex-col rounded-3xl border bg-elevated p-6 transition duration-300",
                  isBest ? "border-violet shadow-glow ring-1 ring-violet" : "border-line hover:-translate-y-1 hover:shadow-lift"
                )}
              >
                <div className="mb-4 flex h-6 items-center gap-2">
                  <AnimatePresence>
                    {isBest && (
                      <motion.span
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        className="flex items-center gap-1 rounded-full bg-violet px-2.5 py-0.5 text-[11px] font-medium text-white"
                      >
                        <Sparkles className="h-3 w-3" /> Best for you
                      </motion.span>
                    )}
                  </AnimatePresence>
                  {p.popular && !isBest && <span className="rounded-full border border-line px-2.5 py-0.5 text-[11px] text-muted">Most popular</span>}
                </div>
                <h3 className="font-medium">{p.name}</h3>
                <p className="text-xs text-muted">{p.tagline}</p>
                <p className="mt-5 font-display text-4xl font-semibold">
                  ${p.price}
                  <span className="text-sm font-normal text-muted">{p.interval ? "/mo" : " once"}</span>
                </p>

                {/* Your cost at this usage */}
                <div className={cn("mt-3 rounded-xl px-3 py-2 text-xs", isBest ? "bg-violet-soft text-violet" : "bg-surface text-muted")}>
                  {p.id === "studio" ? (
                    <>For teams — includes seats &amp; API</>
                  ) : (
                    <>
                      <b className="font-semibold">${cost}</b>/mo for {n} · <b className="font-semibold">${per.toFixed(2)}</b> per project
                    </>
                  )}
                </div>

                <ul className="my-6 space-y-2 text-sm text-muted">
                  {p.features.map((f) => (
                    <li key={f} className="flex gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-violet" /> {f}
                    </li>
                  ))}
                </ul>
                <Link href="/dashboard" className={cn(buttonVariants({ variant: isBest ? "primary" : "outline" }), "mt-auto")}>
                  {isBest ? "Start with this plan" : "Get started"}
                </Link>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
