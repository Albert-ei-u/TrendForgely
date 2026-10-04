"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, TrendingUp } from "lucide-react";

const FALLBACK = ["AI agents at work", "Saturn this weekend", "Streaming rebrand"];
const PLACEHOLDERS = ["Type any topic…", "e.g. the new iPhone", "e.g. Kigali tech week", "e.g. remote work myths"];

// A rising trend line that draws itself across the card.
const LINE = "M0 210 C 80 205, 120 190, 180 196 S 280 170, 340 160 S 440 150, 500 120 S 600 90, 660 70 S 760 40, 820 22";

export function LandingCta() {
  const router = useRouter();
  const [topic, setTopic] = useState("");
  const [ideas, setIdeas] = useState<string[]>(FALLBACK);
  const [ph, setPh] = useState(0);

  // Real headlines as one-click suggestions.
  useEffect(() => {
    fetch("/api/trends")
      .then((r) => r.json())
      .then((d) => {
        const t = (d.global ?? []).slice(0, 3).map((x: { title: string }) => x.title);
        if (t.length) setIdeas(t);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const id = setInterval(() => setPh((p) => (p + 1) % PLACEHOLDERS.length), 2400);
    return () => clearInterval(id);
  }, []);

  const go = (t: string) => router.push(t.trim() ? `/studio?topic=${encodeURIComponent(t.trim())}` : "/studio?new=1");

  return (
    <div className="relative mx-auto max-w-5xl overflow-hidden rounded-[2rem] bg-violet px-6 py-14 text-white md:px-14 md:py-16">
      {/* texture + chart */}
      <div className="absolute inset-0 opacity-25 [background-image:radial-gradient(rgba(255,255,255,.6)_1px,transparent_1px)] [background-size:22px_22px]" />
      <svg viewBox="0 0 820 230" preserveAspectRatio="none" className="absolute bottom-0 right-0 h-3/4 w-1/2 md:w-[45%]" aria-hidden>
        <motion.path
          d={LINE}
          fill="none"
          stroke="white"
          strokeOpacity="0.35"
          strokeWidth="3"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 2, ease: "easeInOut" }}
        />
      </svg>
      <motion.div
        className="absolute right-6 top-6 hidden items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-violet shadow-lift md:flex"
        initial={{ opacity: 0, scale: 0.8 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
        transition={{ delay: 1.8 }}
      >
        <span className="relative grid place-items-center">
          <span className="absolute h-3 w-3 animate-ping rounded-full bg-pink/50" />
          <span className="h-2 w-2 rounded-full bg-pink" />
        </span>
        <TrendingUp className="h-3.5 w-3.5" /> +312% in the last 2 hours
      </motion.div>

      <div className="relative max-w-2xl">
        <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-white/70">Your turn</p>
        <h2 className="font-display text-4xl font-semibold leading-[1.05] tracking-tight md:text-6xl">
          The next trend is
          <br />
          already starting.
        </h2>
        <p className="mt-4 max-w-md text-white/80">Drop in any topic and get scripts, captions, art and a short video before everyone else.</p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            go(topic);
          }}
          className="mt-8 flex max-w-xl items-center gap-2 rounded-2xl bg-white p-2 shadow-lift transition focus-within:ring-4 focus-within:ring-white/30"
        >
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder={PLACEHOLDERS[ph]}
            aria-label="Topic"
            className="h-11 min-w-0 flex-1 bg-transparent px-3 text-[15px] text-fg outline-none placeholder:text-muted"
          />
          <button
            type="submit"
            className="group inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-fg px-5 text-sm font-medium text-white transition hover:bg-fg/85 active:scale-[0.97]"
          >
            Forge it <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-white/60">Trending now:</span>
          {ideas.map((t) => (
            <button
              key={t}
              onClick={() => go(t)}
              className="max-w-[16rem] truncate rounded-full border border-white/30 px-3 py-1 text-white/90 transition hover:border-white hover:bg-white hover:text-violet"
            >
              {t}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
