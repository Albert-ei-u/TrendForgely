"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Briefcase, Camera, FileText, Hash, MapPin, MessageSquare, Mic, Play, ThumbsUp, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

const fade = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const },
};

/** Cycles 0..n-1 every `ms`. */
function useCycle(n: number, ms: number) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((x) => (x + 1) % n), ms);
    return () => clearInterval(id);
  }, [n, ms]);
  return i;
}

function Card({ className, title, text, tone = "plain", children }: {
  className?: string; title: string; text: string; tone?: "plain" | "ink" | "blue"; children: React.ReactNode;
}) {
  return (
    <motion.div {...fade} className={cn("h-full", className)}>
      <div
        className={cn(
          "group flex h-full flex-col overflow-hidden rounded-3xl border transition duration-300 hover:-translate-y-1 hover:shadow-lift",
          tone === "ink" && "border-transparent bg-fg text-bg",
          tone === "blue" && "border-transparent bg-violet text-white",
          tone === "plain" && "border-line bg-elevated hover:border-violet/50"
        )}
      >
        <div className="relative min-h-0 flex-1">{children}</div>
        <div className="p-6 pt-4">
          <h3 className="mb-1 font-display text-lg font-semibold">{title}</h3>
          <p className={cn("text-sm", tone === "plain" ? "text-muted" : "opacity-75")}>{text}</p>
        </div>
      </div>
    </motion.div>
  );
}

/* 1 ── Radar: sweeping beam, blips light up, ranked trends with rising bars. */
const RADAR_TRENDS = [
  { t: "AI agents & desktop security", s: 94, x: 66, y: 30 },
  { t: "Saturn at its brightest", s: 88, x: 30, y: 62 },
  { t: "Streaming giants rebrand", s: 81, x: 72, y: 72 },
];
function RadarDemo() {
  const hot = useCycle(RADAR_TRENDS.length, 1600);
  return (
    <div className="grid h-full grid-cols-[auto_1fr] items-center gap-6 px-6 pt-6">
      <div className="relative h-40 w-40">
        {[1, 0.66, 0.33].map((r) => (
          <span key={r} className="absolute rounded-full border border-white/15" style={{ inset: `${(1 - r) * 50}%` }} />
        ))}
        <span className="absolute left-1/2 top-0 h-full w-px bg-white/10" />
        <span className="absolute left-0 top-1/2 h-px w-full bg-white/10" />
        <motion.div
          className="absolute inset-0 origin-center"
          animate={{ rotate: 360 }}
          transition={{ duration: 3.2, repeat: Infinity, ease: "linear" }}
        >
          <span className="absolute left-1/2 top-0 h-1/2 w-0.5 -translate-x-1/2 origin-bottom bg-violet" />
          <span className="absolute left-1/2 top-0 h-1/2 w-10 origin-bottom-left bg-violet/20 [clip-path:polygon(0_0,100%_10%,0_100%)]" />
        </motion.div>
        {RADAR_TRENDS.map((p, i) => (
          <span key={p.t} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${p.x}%`, top: `${p.y}%` }}>
            <span className={cn("block h-2.5 w-2.5 rounded-full transition", i === hot ? "scale-125 bg-pink" : "bg-white/50")} />
            {i === hot && <span className="absolute inset-0 animate-ping rounded-full bg-pink/60" />}
          </span>
        ))}
      </div>
      <div className="space-y-2.5">
        {RADAR_TRENDS.map((p, i) => (
          <div key={p.t} className={cn("rounded-xl border px-3 py-2 transition", i === hot ? "border-white/25 bg-white/10" : "border-white/10")}>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="truncate font-medium">{p.t}</span>
              <span className={cn("flex shrink-0 items-center gap-1 tabular-nums", i === hot ? "text-pink" : "opacity-60")}>
                <TrendingUp className="h-3 w-3" /> {p.s}%
              </span>
            </div>
            <div className="h-1 overflow-hidden rounded-full bg-white/10">
              <motion.div
                className={cn("h-full rounded-full", i === hot ? "bg-pink" : "bg-white/40")}
                initial={{ width: 0 }}
                whileInView={{ width: `${p.s}%` }}
                viewport={{ once: true }}
                transition={{ duration: 1.2, delay: i * 0.15 }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* 2 ── Near you: dotted map, pins pulse, region switches. */
const PLACES = [
  { name: "Rwanda", story: "Kigali tech week opens", x: 56, y: 58 },
  { name: "United States", story: "City transit overhaul", x: 22, y: 36 },
  { name: "United Kingdom", story: "London housing vote", x: 47, y: 28 },
  { name: "India", story: "Monsoon festival returns", x: 72, y: 46 },
];
function NearYouDemo() {
  const i = useCycle(PLACES.length, 2200);
  const p = PLACES[i];
  return (
    <div className="relative h-full p-5">
      <div className="absolute inset-4 rounded-2xl bg-surface [background-image:radial-gradient(hsl(var(--fg)/0.18)_1.2px,transparent_1.2px)] [background-size:12px_12px]" />
      {PLACES.map((q, j) => (
        <motion.span
          key={q.name}
          className="absolute -translate-x-1/2 -translate-y-full"
          style={{ left: `${q.x}%`, top: `${q.y}%` }}
          animate={{ scale: j === i ? 1.15 : 0.8, opacity: j === i ? 1 : 0.35 }}
        >
          <MapPin className={cn("h-6 w-6", j === i ? "fill-violet/20 text-violet" : "text-fg")} />
        </motion.span>
      ))}
      <AnimatePresence mode="wait">
        <motion.div
          key={p.name}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          className="absolute bottom-5 left-5 right-5 rounded-xl border border-line bg-elevated px-3 py-2 shadow-sm"
        >
          <p className="text-[10px] font-semibold uppercase tracking-wider text-violet">{p.name}</p>
          <p className="text-xs font-medium">{p.story}</p>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/* 3 ── Platforms & tones: icons orbit, tone word swaps. */
const ORBIT = [Play, MessageSquare, Camera, Hash, Briefcase, ThumbsUp, FileText, Mic];
const TONES = ["Funny", "Professional", "Inspirational", "Sarcastic", "Storytelling", "Educational", "Conversational", "Informative"];
function PlatformsDemo() {
  const t = useCycle(TONES.length, 1400);
  return (
    <div className="relative grid h-full place-items-center">
      <motion.div className="absolute h-44 w-44" animate={{ rotate: 360 }} transition={{ duration: 24, repeat: Infinity, ease: "linear" }}>
        <span className="absolute inset-0 rounded-full border border-dashed border-line" />
        {ORBIT.map((Icon, i) => {
          const a = (i / ORBIT.length) * Math.PI * 2;
          return (
            <motion.span
              key={i}
              className="absolute grid h-9 w-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-xl border border-line bg-elevated shadow-sm"
              style={{ left: `${50 + 50 * Math.cos(a)}%`, top: `${50 + 50 * Math.sin(a)}%` }}
              animate={{ rotate: -360 }}
              transition={{ duration: 24, repeat: Infinity, ease: "linear" }}
            >
              <Icon className="h-4 w-4 text-fg/70" />
            </motion.span>
          );
        })}
      </motion.div>
      <div className="relative text-center">
        <p className="text-[10px] uppercase tracking-wider text-muted">Tone</p>
        <AnimatePresence mode="wait">
          <motion.p
            key={TONES[t]}
            initial={{ opacity: 0, y: 6, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -6, filter: "blur(4px)" }}
            className="font-display text-sm font-semibold text-violet"
          >
            {TONES[t]}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  );
}

/* 4 ── Thumbnails & art: a stack of cards that fans out on hover. */
function ArtDemo() {
  return (
    <div className="relative grid h-full place-items-center">
      <div className="relative h-32 w-48">
        <div className="absolute inset-0 rounded-xl border border-line bg-[#FDEEE3] shadow-sm transition duration-500 group-hover:-translate-x-14 group-hover:-rotate-12 -rotate-6">
          <span className="absolute left-[28%] top-[24%] h-[46%] w-[30%] rounded-full bg-pink" />
          <span className="absolute left-[36%] top-[40%] h-1.5 w-1.5 rounded-full bg-fg" />
          <span className="absolute left-[48%] top-[40%] h-1.5 w-1.5 rounded-full bg-fg" />
          <span className="absolute bottom-2 left-2 text-[9px] font-semibold text-fg/60">Kawaii</span>
        </div>
        <div className="absolute inset-0 rounded-xl border border-line bg-surface shadow-sm transition duration-500 group-hover:translate-x-14 group-hover:rotate-12 rotate-6">
          <span className="absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-fg" />
          <span className="absolute left-1/2 top-1/2 h-px w-24 -translate-x-1/2 bg-fg" />
          <span className="absolute bottom-2 left-2 text-[9px] font-semibold text-fg/60">Minimal</span>
        </div>
        <div className="absolute inset-0 rounded-xl bg-fg p-3 text-white shadow-lift transition duration-500 group-hover:-translate-y-3">
          <span className="rounded bg-pink px-1.5 py-0.5 text-[8px] font-bold uppercase">New</span>
          <p className="mt-2 font-display text-sm font-bold uppercase leading-tight">
            5 tools every
            <br />
            <span className="text-[#7FA6FF]">creator needs</span>
          </p>
          <span className="absolute bottom-2 right-2 grid h-6 w-6 place-items-center rounded-full bg-white text-fg">
            <Play className="h-3 w-3 fill-current" />
          </span>
        </div>
      </div>
      <p className="absolute bottom-1 text-[10px] text-muted opacity-0 transition group-hover:opacity-100">3 styles from one topic</p>
    </div>
  );
}

/* 5 ── Short videos: a frame that morphs 9:16 → 1:1 → 16:9 with captions. */
const SHAPES = [
  { label: "9:16", w: 72, h: 128 },
  { label: "1:1", w: 112, h: 112 },
  { label: "16:9", w: 168, h: 96 },
];
const CAPTIONS = ["Saturn is shining tonight", "Here's when to look up", "No telescope needed"];
function VideoDemo() {
  const i = useCycle(SHAPES.length, 2000);
  const c = useCycle(CAPTIONS.length, 1300);
  const s = SHAPES[i];
  return (
    <div className="relative grid h-full place-items-center">
      <motion.div
        className="relative overflow-hidden rounded-xl border-2 border-white/80 bg-white/15"
        animate={{ width: s.w, height: s.h }}
        transition={{ type: "spring", stiffness: 160, damping: 20 }}
      >
        <motion.div
          className="absolute left-1.5 right-1.5 top-1.5 h-0.5 origin-left rounded-full bg-white"
          animate={{ scaleX: [0, 1] }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
        />
        <span className="absolute left-1/2 top-1/2 grid h-7 w-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-violet">
          <Play className="h-3.5 w-3.5 fill-current" />
        </span>
        <AnimatePresence mode="wait">
          <motion.p
            key={CAPTIONS[c]}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute inset-x-1.5 bottom-1.5 rounded bg-black/40 px-1 py-0.5 text-center text-[8px] font-semibold leading-tight"
          >
            {CAPTIONS[c]}
          </motion.p>
        </AnimatePresence>
      </motion.div>
      <div className="absolute bottom-1 flex gap-1 text-[10px]">
        {SHAPES.map((x, j) => (
          <span key={x.label} className={cn("rounded px-1.5 py-0.5 transition", j === i ? "bg-white text-violet" : "opacity-60")}>{x.label}</span>
        ))}
      </div>
    </div>
  );
}

export function FeaturesBento() {
  return (
    <div className="grid gap-4 md:auto-rows-[340px] md:grid-cols-6">
      <Card className="md:col-span-4" tone="ink" title="Live trend radar" text="Global and local trends from news and social, refreshed every hour and scored for viral potential.">
        <RadarDemo />
      </Card>
      <Card className="md:col-span-2" title="Near you" text="Switch region to see what your local audience is talking about.">
        <NearYouDemo />
      </Card>
      <Card className="md:col-span-2" title="8 platforms, 8 tones" text="YouTube, TikTok, Instagram, X, LinkedIn, Facebook, blogs and podcasts.">
        <PlatformsDemo />
      </Card>
      <Card className="md:col-span-2" title="Thumbnails & art" text="Click-worthy thumbnails plus Kawaii, Realistic, Minimalist or Bold variations. Hover me.">
        <ArtDemo />
      </Card>
      <Card className="md:col-span-2" tone="blue" title="Short videos" text="Vertical, square or wide shorts with motion and captions, made in your browser.">
        <VideoDemo />
      </Card>
    </div>
  );
}
