"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight, Activity, Sparkles, Image as ImageIcon, Clapperboard, Globe2, Zap, Check, Play, Camera,
  Briefcase, Mic, MessageSquare, FileText, Hash, TrendingUp, ArrowUpRight,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { buttonVariants } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/misc";
import { PLANS } from "@/lib/plans";
import { FeaturesBento } from "@/components/landing/features";
import { PlatformPreview } from "@/components/landing/platform-preview";
import { cn } from "@/lib/utils";

const fade = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const },
};

const PLATFORMS = [
  { icon: Play, label: "YouTube" },
  { icon: Camera, label: "Instagram" },
  { icon: Briefcase, label: "LinkedIn" },
  { icon: Mic, label: "Podcast" },
  { icon: MessageSquare, label: "TikTok" },
  { icon: FileText, label: "Blog" },
  { icon: Hash, label: "X" },
];

type Headline = { id: string; title: string; category: string };

// Real headlines from /api/trends, scrolling under the hero.
function LiveTicker() {
  const [items, setItems] = useState<Headline[]>([]);
  useEffect(() => {
    fetch("/api/trends")
      .then((r) => r.json())
      .then((d) => setItems((d.global ?? []).slice(0, 12)))
      .catch(() => {});
  }, []);
  if (!items.length) return <div className="h-12 border-y border-line bg-surface" />;
  const loop = [...items, ...items];
  return (
    <div className="relative overflow-hidden border-y border-line bg-surface py-3">
      <div className="ticker flex w-max gap-10">
        {loop.map((t, i) => (
          <Link
            key={`${t.id}-${i}`}
            href={`/studio?topic=${encodeURIComponent(t.title)}`}
            className="group flex items-center gap-2 whitespace-nowrap text-sm text-muted hover:text-fg"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-pink" />
            <span className="font-medium text-fg/40">{t.category}</span>
            {t.title}
            <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition group-hover:opacity-100" />
          </Link>
        ))}
      </div>
    </div>
  );
}

// ── Hero product preview ───────────────────────────────────────────────
// Click a trend (or wait): the script types out per platform tab, and the
// assets "generate" (shimmer) then pop in as realistic mini mockups.

const HERO_TRENDS = [
  {
    title: "AI agents reshape desktop security",
    short: ["Your laptop", "has a bodyguard"],
    cat: "Tech",
    score: 94,
    spark: [4, 6, 5, 9, 8, 13, 18],
    texts: [
      "Your laptop just got a new security guard — and it's because of AI. Here's what changed this week, and the one setting you should check today…",
      "POV: your computer starts asking AI agents for ID. New macOS rules explained in 30 sec #TechTok #AI",
      "AI agents now need permission like any new hire. Apple's latest change is a lesson for every team adopting automation: trust, but verify.",
    ],
  },
  {
    title: "Saturn at its brightest this weekend",
    short: ["Saturn is", "shining tonight"],
    cat: "Science",
    score: 88,
    spark: [3, 4, 4, 6, 9, 11, 15],
    texts: [
      "Look up this weekend — Saturn hits its brightest of the year. Here's exactly when and where to look, no telescope needed…",
      "Saturn said main character energy this weekend. Brightest of the year, visible with your eyes #Space #NightSky",
      "Rare moments make great stories. This weekend Saturn is at peak brightness — a reminder that timing is everything in marketing, too.",
    ],
  },
  {
    title: "Streaming giants reveal new name",
    short: ["The new", "streaming giant"],
    cat: "Media",
    score: 81,
    spark: [5, 5, 7, 6, 8, 10, 12],
    texts: [
      "Two streaming giants just merged and revealed their new name. What it means for your subscriptions, prices and favorite shows…",
      "Your watchlist is about to change. The new streaming giant explained before you hit play #Streaming #News",
      "A merger is only as strong as its brand. Today's streaming rebrand shows how a name can carry billions in expectations.",
    ],
  },
];
const HERO_TABS = [
  { label: "YouTube", Icon: Play },
  { label: "TikTok", Icon: MessageSquare },
  { label: "LinkedIn", Icon: Briefcase },
];

function Sparkline({ points, active }: { points: number[]; active: boolean }) {
  const max = Math.max(...points);
  const d = points.map((v, i) => `${(i / (points.length - 1)) * 56},${20 - (v / max) * 18}`).join(" ");
  return (
    <svg viewBox="0 0 56 22" className="h-5 w-14" aria-hidden>
      <motion.polyline
        points={d}
        fill="none"
        stroke={active ? "hsl(var(--violet))" : "hsl(var(--muted))"}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.8 }}
      />
    </svg>
  );
}

function AssetFrame({ ready, label, children }: { ready: boolean; label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="relative flex-1 overflow-hidden rounded-xl border border-line bg-elevated">
        {ready ? (
          <motion.div initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.45 }} className="absolute inset-0">
            {children}
          </motion.div>
        ) : (
          <div className="absolute inset-0 bg-surface">
            <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-fg/[0.06] to-transparent" />
          </div>
        )}
      </div>
      <div className="flex items-center justify-between px-0.5 text-[10px]">
        <span className="truncate font-medium text-fg/70">{label}</span>
        {ready ? (
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="grid h-3.5 w-3.5 shrink-0 place-items-center rounded-full bg-success text-white">
            <Check className="h-2.5 w-2.5" strokeWidth={3} />
          </motion.span>
        ) : (
          <span className="shrink-0 text-muted">generating…</span>
        )}
      </div>
    </div>
  );
}

function HeroVisual() {
  const [trend, setTrend] = useState(0);
  const [tab, setTab] = useState(0);
  const [chars, setChars] = useState(0);
  const t = HERO_TRENDS[trend];
  const text = t.texts[tab];
  const progress = chars / text.length;

  // Type → pause → next tab; after the last tab, move to the next trend.
  useEffect(() => {
    if (chars < text.length) {
      const id = setTimeout(() => setChars((c) => Math.min(text.length, c + 2)), 16);
      return () => clearTimeout(id);
    }
    const id = setTimeout(() => {
      setChars(0);
      if (tab < HERO_TABS.length - 1) setTab(tab + 1);
      else {
        setTab(0);
        setTrend((x) => (x + 1) % HERO_TRENDS.length);
      }
    }, 2000);
    return () => clearTimeout(id);
  }, [chars, text.length, tab]);

  const pick = (i: number) => {
    setTrend(i);
    setTab(0);
    setChars(0);
  };

  // Assets appear one by one while the first script is written.
  const ready = (n: number) => tab > 0 || progress > 0.35 + n * 0.22;

  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.9, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className="relative mx-auto mt-16 max-w-5xl text-left"
    >
      <div className="overflow-hidden rounded-3xl border border-line bg-elevated shadow-lift">
        {/* Window chrome */}
        <div className="flex items-center gap-2 border-b border-line bg-surface px-4 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-fg/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-fg/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-fg/15" />
          <span className="mx-auto rounded-md border border-line bg-elevated px-3 py-0.5 text-[11px] text-muted">trendforgely.app/studio</span>
          <span className="flex items-center gap-1.5 text-[11px] text-muted">
            <span className="relative grid place-items-center">
              <span className="absolute h-2.5 w-2.5 animate-ping rounded-full bg-success/40" />
              <span className="h-1.5 w-1.5 rounded-full bg-success" />
            </span>
            Live
          </span>
        </div>

        <div className="grid gap-3 p-3 md:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]">
          {/* Trends */}
          <div className="flex flex-col gap-2">
            <p className="px-1 pt-1 text-[10px] font-semibold uppercase tracking-wider text-muted">Rising now · click one</p>
            {HERO_TRENDS.map((x, i) => {
              const active = i === trend;
              return (
                <button
                  key={x.title}
                  onClick={() => pick(i)}
                  className={cn(
                    "relative rounded-xl border p-3 text-left transition",
                    active ? "border-violet bg-elevated shadow-glow" : "border-line bg-surface hover:border-fg/20"
                  )}
                >
                  <div className="mb-1.5 flex items-center justify-between">
                    <Badge tone={active ? "violet" : "neutral"}>{x.cat}</Badge>
                    <span className="flex items-center gap-1.5">
                      <Sparkline points={x.spark} active={active} />
                      <span className={cn("text-[11px] font-semibold tabular-nums", active ? "text-violet" : "text-muted")}>{x.score}%</span>
                    </span>
                  </div>
                  <p className="text-sm font-medium leading-snug">{x.title}</p>
                </button>
              );
            })}
          </div>

          {/* Forge panel */}
          <div className="flex min-w-0 flex-col rounded-2xl border border-line bg-surface p-4">
            <div className="mb-3 flex items-center gap-1 border-b border-line">
              {HERO_TABS.map(({ label, Icon }, i) => (
                <button
                  key={label}
                  onClick={() => {
                    setTab(i);
                    setChars(0);
                  }}
                  className={cn("relative flex items-center gap-1.5 px-3 pb-2 text-xs transition", i === tab ? "text-fg" : "text-muted hover:text-fg")}
                >
                  <Icon className="h-3.5 w-3.5" /> {label}
                  {i === tab && <motion.span layoutId="hero-tab" className="absolute inset-x-1 -bottom-px h-0.5 rounded-full bg-violet" />}
                </button>
              ))}
              <span className="ml-auto flex items-center gap-1 pb-2 text-[11px] text-muted">
                <Sparkles className="h-3 w-3 text-violet" /> Forging
              </span>
            </div>

            <p className="min-h-[88px] text-sm leading-relaxed">
              {text.slice(0, chars)}
              <span className="ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 animate-pulse bg-violet" />
            </p>
            <div className="mb-4 flex items-center gap-2">
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-line">
                <div className="h-full rounded-full bg-violet transition-all" style={{ width: `${progress * 100}%` }} />
              </div>
              <span className="text-[10px] tabular-nums text-muted">{chars} chars</span>
            </div>

            {/* Assets */}
            <div className="mt-auto grid h-36 grid-cols-[minmax(0,1.7fr)_minmax(0,0.75fr)_minmax(0,1fr)] gap-2.5">
              <AssetFrame ready={ready(0)} label="Thumbnail · 16:9">
                <div className="relative h-full w-full bg-fg p-3 text-white">
                  <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:10px_10px]" />
                  <span className="relative rounded bg-pink px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wide">New</span>
                  <p className="relative mt-1.5 font-display text-[15px] font-bold uppercase leading-[1.05]">
                    {t.short[0]}
                    <br />
                    <span className="text-[#7FA6FF]">{t.short[1]}</span>
                  </p>
                  <span className="absolute bottom-2 right-2 grid h-6 w-6 place-items-center rounded-full bg-white text-fg">
                    <Play className="h-3 w-3 fill-current" />
                  </span>
                </div>
              </AssetFrame>

              <AssetFrame ready={ready(1)} label="Short · 9:16">
                <div className="relative h-full w-full bg-violet text-white">
                  <motion.div
                    className="absolute left-1.5 right-1.5 top-1.5 h-0.5 origin-left rounded-full bg-white"
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                  />
                  <motion.div className="absolute inset-x-0 top-6 grid place-items-center" animate={{ scale: [1, 1.1, 1] }} transition={{ duration: 2.5, repeat: Infinity }}>
                    <Clapperboard className="h-6 w-6 opacity-90" />
                  </motion.div>
                  <p className="absolute inset-x-1.5 bottom-2 rounded bg-black/40 px-1 py-0.5 text-center text-[8px] font-semibold leading-tight">
                    {t.short.join(" ")}
                  </p>
                </div>
              </AssetFrame>

              <AssetFrame ready={ready(2)} label="Art · Kawaii">
                <div className="relative h-full w-full bg-[#FDEEE3]">
                  <motion.span className="absolute left-[18%] top-[22%] h-[46%] w-[46%] rounded-full bg-pink" animate={{ y: [0, -4, 0] }} transition={{ duration: 3, repeat: Infinity }} />
                  <span className="absolute right-[14%] top-[16%] h-[24%] w-[24%] rounded-full bg-violet" />
                  <span className="absolute bottom-[14%] right-[20%] h-[18%] w-[40%] rounded-full bg-fg" />
                  <span className="absolute left-[30%] top-[38%] h-1.5 w-1.5 rounded-full bg-fg" />
                  <span className="absolute left-[46%] top-[38%] h-1.5 w-1.5 rounded-full bg-fg" />
                </div>
              </AssetFrame>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// "One topic, every platform": native-looking previews per platform.
function PlatformPicker() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-20">
      <motion.div {...fade}>
        <PlatformPreview />
      </motion.div>
    </section>
  );
}

export default function Landing() {
  return (
    <div className="relative overflow-x-hidden">
      <header className="fixed inset-x-0 top-0 z-50 border-b border-line bg-bg/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Logo />
          <nav className="hidden gap-8 text-sm text-muted md:flex">
            <a href="#features" className="hover:text-fg">Features</a>
            <a href="#how" className="hover:text-fg">How it works</a>
            <a href="#pricing" className="hover:text-fg">Pricing</a>
            <Link href="/about" className="hover:text-fg">About</Link>
          </nav>
          <Link href="/dashboard" className={buttonVariants({ size: "sm" })}>
            Open app <ArrowRight />
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="relative px-5 pb-20 pt-36 text-center">
        <div className="grid-bg absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <motion.div {...fade} className="mx-auto max-w-3xl">
          <Badge tone="violet" className="mb-6 px-3 py-1 text-xs">
            <Zap className="h-3 w-3" /> Live trends · updated hourly
          </Badge>
          <h1 className="font-display text-5xl font-semibold leading-[1.05] tracking-tight md:text-7xl">
            Catch the trend.
            <br />
            <span className="relative inline-block text-violet">
              Ship the content.
              <svg viewBox="0 0 300 12" className="absolute -bottom-2 left-0 w-full" aria-hidden>
                <motion.path
                  d="M2 9 Q 150 -2 298 8"
                  fill="none"
                  stroke="hsl(var(--pink))"
                  strokeWidth="4"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ delay: 0.6, duration: 0.8 }}
                />
              </svg>
            </span>
          </h1>
          <p className="mx-auto mt-7 max-w-xl text-lg text-muted">
            TrendForgely spots what&apos;s blowing up right now and turns it into scripts, captions, thumbnails and short
            videos for every platform — in seconds.
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Link href="/dashboard" className={buttonVariants({ size: "lg" })}>
              Start forging free <ArrowRight />
            </Link>
            <a href="#how" className={buttonVariants({ size: "lg", variant: "secondary" })}>
              See how it works
            </a>
          </div>
        </motion.div>
        <HeroVisual />
      </section>

      <LiveTicker />

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl px-5 py-24">
        <motion.div {...fade} className="mb-12 max-w-xl">
          <h2 className="font-display text-4xl font-semibold tracking-tight">Everything between “that’s trending” and “posted”.</h2>
        </motion.div>
        <FeaturesBento />
      </section>

      <PlatformPicker />

      {/* How it works */}
      <section id="how" className="border-y border-line bg-surface px-5 py-24">
        <div className="mx-auto max-w-6xl">
          <motion.h2 {...fade} className="mb-14 text-center font-display text-4xl font-semibold tracking-tight">
            Four steps. Under a minute.
          </motion.h2>
          <div className="grid gap-4 md:grid-cols-4">
            {[
              ["Spot", "Pick a live trend or type your own idea."],
              ["Shape", "Choose platforms, tone, and add your own instructions."],
              ["Forge", "Texts, thumbnail, art and a short video, generated together."],
              ["Ship", "Export clean HD files and post everywhere."],
            ].map(([t, d], i) => (
              <motion.div key={t} {...fade} transition={{ ...fade.transition, delay: i * 0.08 }}>
                <Card className="group h-full p-6 transition hover:-translate-y-1 hover:border-violet">
                  <span className="font-display text-5xl font-semibold text-fg/10 transition group-hover:text-violet">0{i + 1}</span>
                  <h3 className="mt-4 font-display text-xl font-semibold">{t}</h3>
                  <p className="mt-2 text-sm text-muted">{d}</p>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="mx-auto max-w-6xl px-5 py-24">
        <motion.div {...fade} className="mb-14 text-center">
          <h2 className="font-display text-4xl font-semibold tracking-tight">Free to create. Pay to export.</h2>
          <p className="mt-3 text-muted">Generate and preview as much as you like. Only pay when you download.</p>
        </motion.div>
        <div className="grid gap-4 md:grid-cols-4">
          {PLANS.map((p) => (
            <motion.div key={p.id} {...fade}>
              <Card className={cn("relative flex h-full flex-col p-6 transition hover:-translate-y-1 hover:shadow-lift", p.popular && "border-violet ring-1 ring-violet")}>
                {p.popular && <Badge className="absolute -top-2.5 left-6 border-violet bg-violet text-white">Most popular</Badge>}
                <h3 className="font-medium">{p.name}</h3>
                <p className="text-xs text-muted">{p.tagline}</p>
                <p className="my-5 font-display text-4xl font-semibold">
                  ${p.price}
                  <span className="text-sm font-normal text-muted">{p.interval ? "/mo" : " once"}</span>
                </p>
                <ul className="mb-6 space-y-2 text-sm text-muted">
                  {p.features.map((f) => (
                    <li key={f} className="flex gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-violet" /> {f}
                    </li>
                  ))}
                </ul>
                <Link href="/dashboard" className={cn(buttonVariants({ variant: p.popular ? "primary" : "outline" }), "mt-auto")}>
                  Get started
                </Link>
              </Card>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 pb-24">
        <motion.div {...fade} className="relative mx-auto max-w-4xl overflow-hidden rounded-3xl bg-violet p-12 text-center text-white md:p-16">
          <div className="absolute inset-0 opacity-25 [background-image:radial-gradient(rgba(255,255,255,.6)_1px,transparent_1px)] [background-size:22px_22px]" />
          <h2 className="relative font-display text-4xl font-semibold tracking-tight md:text-5xl">The next trend is already starting.</h2>
          <p className="relative mx-auto mt-4 max-w-md opacity-80">Be the first creator to post about it.</p>
          <Link href="/dashboard" className={cn(buttonVariants({ size: "lg" }), "relative mt-8 bg-white text-violet shadow-none hover:bg-white/90")}>
            Open TrendForgely <ArrowRight />
          </Link>
        </motion.div>
      </section>

      <footer className="border-t border-line px-5 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-sm text-muted md:flex-row">
          <Logo />
          <div className="flex gap-6">
            <Link href="/about" className="hover:text-fg">About</Link>
            <a href="#pricing" className="hover:text-fg">Pricing</a>
            <Link href="/community" className="hover:text-fg">Community</Link>
          </div>
          <p>© 2026 TrendForgely</p>
        </div>
      </footer>
    </div>
  );
}
