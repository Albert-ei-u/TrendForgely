"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles, Flame, GraduationCap, Laugh, Rocket, Heart, Briefcase, ArrowRight, Search, Crown } from "lucide-react";
import { cn } from "@/lib/utils";

/*
  Proven content formats. Each card shows the format's "beats" (its structure)
  as a visual outline, and opens the Studio pre-filled.
*/

type Template = {
  cat: string;
  icon: React.ElementType;
  title: string;
  topic: string;
  note: string;
  beats: string[];
  best: string;
};

const TEMPLATES: Template[] = [
  { cat: "Explainers", icon: GraduationCap, title: "Explain it like I'm 5", topic: "Why everyone is talking about AI agents", note: "Break the topic into 3 simple analogies a kid would understand.", beats: ["Hook", "Analogy 1", "Analogy 2", "Analogy 3", "Takeaway"], best: "YouTube · TikTok" },
  { cat: "Explainers", icon: GraduationCap, title: "Myth vs. fact", topic: "The truth about intermittent fasting", note: "Structure as 3 myths, each followed by the real fact.", beats: ["Myth", "Fact", "Myth", "Fact", "Myth", "Fact"], best: "Instagram · X" },
  { cat: "Hot takes", icon: Flame, title: "Unpopular opinion", topic: "Remote work is overrated", note: "Open with a bold unpopular opinion, back it with 2 arguments, invite debate.", beats: ["Bold claim", "Argument", "Argument", "Your turn?"], best: "X · LinkedIn" },
  { cat: "Hot takes", icon: Flame, title: "What nobody tells you", topic: "Starting a business in your 20s", note: "Reveal 3 things insiders know but rarely say.", beats: ["Tease", "Secret 1", "Secret 2", "Secret 3", "CTA"], best: "TikTok · YouTube" },
  { cat: "Funny", icon: Laugh, title: "Expectation vs. reality", topic: "Working from home", note: "Contrast expectation vs reality in short punchy beats.", beats: ["Expect", "Reality", "Expect", "Reality", "Punchline"], best: "TikTok · Instagram" },
  { cat: "Funny", icon: Laugh, title: "POV skit", topic: "POV: you just discovered a new viral trend", note: "Write as a short POV skit with on-screen text cues.", beats: ["POV setup", "Twist", "Reaction", "Punchline"], best: "TikTok" },
  { cat: "Growth", icon: Rocket, title: "Listicle that hooks", topic: "5 free tools every creator needs", note: "Number each item, one line on why it matters, end with a save-this CTA.", beats: ["Hook", "1", "2", "3", "4", "5", "Save it"], best: "Instagram · LinkedIn" },
  { cat: "Growth", icon: Rocket, title: "Before → after", topic: "Redesigning my morning routine", note: "Tell it as a transformation: before, turning point, after.", beats: ["Before", "Turning point", "After", "Lesson"], best: "YouTube · Instagram" },
  { cat: "Story", icon: Heart, title: "Personal story", topic: "The day I almost quit", note: "Use storytelling: setup, conflict, lesson. Keep it honest and warm.", beats: ["Setup", "Conflict", "Climax", "Lesson"], best: "LinkedIn · Podcast" },
  { cat: "Business", icon: Briefcase, title: "Industry breakdown", topic: "How streaming companies actually make money", note: "Explain the business model with one surprising number.", beats: ["Question", "Big number", "How it works", "So what?"], best: "YouTube · Blog" },
];

const CATS = ["All", ...Array.from(new Set(TEMPLATES.map((t) => t.cat)))];
const FEATURED = TEMPLATES[2];

const href = (t: Template) => `/studio?topic=${encodeURIComponent(t.topic)}&note=${encodeURIComponent(t.note)}`;

function Beats({ beats, light }: { beats: string[]; light?: boolean }) {
  return (
    <div className="flex items-center gap-1">
      {beats.map((b, i) => (
        <motion.span
          key={i}
          title={b}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ delay: 0.15 + i * 0.06 }}
          className={cn(
            "h-6 flex-1 origin-left truncate rounded-md px-1.5 text-[9px] font-medium leading-6",
            light ? (i === 0 ? "bg-white text-violet" : "bg-white/20 text-white") : i === 0 ? "bg-violet text-white" : "bg-surface text-muted"
          )}
        >
          {b}
        </motion.span>
      ))}
    </div>
  );
}

export default function CommunityPage() {
  const [cat, setCat] = useState("All");
  const [q, setQ] = useState("");

  const shown = useMemo(
    () =>
      TEMPLATES.filter((t) => cat === "All" || t.cat === cat).filter((t) =>
        `${t.title} ${t.note} ${t.cat}`.toLowerCase().includes(q.toLowerCase())
      ),
    [cat, q]
  );

  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight">Community formats</h1>
          <p className="mt-1 text-sm text-muted">Proven structures creators use. Pick one, drop in any trend.</p>
        </div>
        <div className="flex h-10 items-center gap-2 rounded-xl border border-line bg-elevated px-3 focus-within:border-violet">
          <Search className="h-4 w-4 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search formats…" className="w-48 bg-transparent text-sm outline-none placeholder:text-muted" />
        </div>
      </div>

      {/* Format of the week */}
      {!q && cat === "All" && (
        <Link href={href(FEATURED)} className="group mb-8 block overflow-hidden rounded-3xl bg-violet p-6 text-white transition hover:shadow-lift md:p-8">
          <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] md:items-center">
            <div>
              <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
                <Crown className="h-3.5 w-3.5" /> Format of the week
              </span>
              <h2 className="font-display text-3xl font-semibold">{FEATURED.title}</h2>
              <p className="mt-2 max-w-md text-sm text-white/80">{FEATURED.note}</p>
              <span className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-medium text-violet">
                <Sparkles className="h-4 w-4" /> Use this format <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </span>
            </div>
            <div className="rounded-2xl bg-white/10 p-5">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-white/70">The structure</p>
              <Beats beats={FEATURED.beats} light />
              <div className="mt-4 space-y-2 text-sm">
                <p className="rounded-lg bg-white/10 px-3 py-2">“Remote work is overrated. Here&apos;s why.”</p>
                <p className="rounded-lg bg-white/5 px-3 py-2 text-white/80">1. Collaboration suffers in ways you don&apos;t see…</p>
                <p className="rounded-lg bg-white/5 px-3 py-2 text-white/80">2. Your career visibility drops…</p>
                <p className="rounded-lg bg-white/10 px-3 py-2">Agree or disagree? Tell me below.</p>
              </div>
            </div>
          </div>
        </Link>
      )}

      <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
        {CATS.map((c) => {
          const n = c === "All" ? TEMPLATES.length : TEMPLATES.filter((t) => t.cat === c).length;
          return (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={cn("relative flex shrink-0 items-center gap-2 rounded-full border px-4 py-1.5 text-sm transition", cat === c ? "border-transparent text-white" : "border-line bg-elevated text-muted hover:text-fg")}
            >
              {cat === c && <motion.span layoutId="comm-cat" className="absolute inset-0 rounded-full bg-fg" />}
              <span className="relative">{c}</span>
              <span className={cn("relative rounded-full px-1.5 text-[11px]", cat === c ? "bg-white/20" : "bg-surface")}>{n}</span>
            </button>
          );
        })}
      </div>

      <motion.div layout className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence>
          {shown.map((t) => (
            <motion.div key={t.title} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }}>
              <Link href={href(t)} className="group flex h-full flex-col rounded-2xl border border-line bg-elevated p-5 transition hover:-translate-y-1 hover:border-violet hover:shadow-lift">
                <div className="mb-4 flex items-center justify-between">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-violet-soft text-violet transition group-hover:rotate-6 group-hover:scale-110">
                    <t.icon className="h-[18px] w-[18px]" />
                  </span>
                  <span className="text-[11px] text-muted">Best on {t.best}</span>
                </div>
                <h3 className="font-display text-lg font-semibold">{t.title}</h3>
                <p className="mt-1 text-sm text-muted">{t.note}</p>
                <div className="mt-4">
                  <Beats beats={t.beats} />
                </div>
                <div className="mt-auto flex items-center justify-between pt-5 text-xs">
                  <span className="truncate text-muted">e.g. “{t.topic}”</span>
                  <span className="flex shrink-0 items-center gap-1 font-medium text-violet">
                    Use <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
      {shown.length === 0 && <p className="py-10 text-center text-sm text-muted">No formats match “{q}”.</p>}
    </div>
  );
}
