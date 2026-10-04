"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Play, Camera, Briefcase, Mic, MessageSquare, FileText, Hash, Heart, MessageCircle, Send, Bookmark,
  Repeat2, ThumbsUp, Share2, Music2, Pause, Clock, Ruler, Tag,
} from "lucide-react";
import { cn } from "@/lib/utils";

/*
  "One topic, every platform": the same trend (Saturn) rendered as a native-looking
  post for each platform. Auto-cycles until the visitor picks one.
*/

const TOPIC = "Saturn at its brightest this weekend";

type Spec = { len: string; tags: string; extra: string };
const PLATFORMS: { id: string; label: string; icon: React.ElementType; spec: Spec }[] = [
  { id: "youtube", label: "YouTube", icon: Play, spec: { len: "8–10 min script", tags: "3 tags", extra: "Hook in 3s" } },
  { id: "tiktok", label: "TikTok", icon: Music2, spec: { len: "< 150 chars", tags: "3 trending tags", extra: "On-screen text" } },
  { id: "instagram", label: "Instagram", icon: Camera, spec: { len: "< 2,200 chars", tags: "5–10 hashtags", extra: "Save-this CTA" } },
  { id: "x", label: "X", icon: Hash, spec: { len: "6 posts × 280", tags: "1–2 tags", extra: "Numbered thread" } },
  { id: "linkedin", label: "LinkedIn", icon: Briefcase, spec: { len: "< 1,300 chars", tags: "3 tags", extra: "Ends with a question" } },
  { id: "podcast", label: "Podcast", icon: Mic, spec: { len: "Intro + 4 points", tags: "Show notes", extra: "Spoken style" } },
  { id: "blog", label: "Blog", icon: FileText, spec: { len: "SEO title + intro", tags: "Meta description", extra: "Skimmable" } },
];

function Avatar({ className }: { className?: string }) {
  return <span className={cn("grid shrink-0 place-items-center rounded-full bg-violet text-[10px] font-bold text-white", className)}>TF</span>;
}

function Planet({ className }: { className?: string }) {
  return (
    <div className={cn("relative grid place-items-center overflow-hidden bg-fg", className)}>
      <div className="absolute inset-0 opacity-30 [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:14px_14px]" />
      <div className="relative h-1/3 w-1/3 min-h-10 min-w-10">
        <span className="absolute inset-0 rounded-full bg-[#F4C77B]" />
        <span className="absolute left-1/2 top-1/2 h-[28%] w-[190%] -translate-x-1/2 -translate-y-1/2 -rotate-12 rounded-[50%] border-[3px] border-[#F9E3B5]/90" />
      </div>
    </div>
  );
}

function YouTube() {
  return (
    <div>
      <div className="relative">
        <Planet className="aspect-video rounded-xl" />
        <span className="absolute left-3 top-3 rounded bg-pink px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">Tonight</span>
        <p className="absolute bottom-3 left-3 font-display text-xl font-bold uppercase leading-none text-white">
          Look up<br /><span className="text-[#F4C77B]">this weekend</span>
        </p>
        <span className="absolute bottom-3 right-3 rounded bg-black/70 px-1.5 text-[10px] text-white">8:42</span>
      </div>
      <div className="mt-3 flex gap-3">
        <Avatar className="h-8 w-8" />
        <div className="min-w-0">
          <p className="text-sm font-semibold leading-snug">Saturn Is Brighter Than It&apos;s Been All Year — Here&apos;s When to Look</p>
          <p className="mt-0.5 text-xs text-muted">TrendForgely · 12K views · 2 hours ago</p>
        </div>
      </div>
    </div>
  );
}

function TikTok() {
  return (
    <div className="mx-auto w-48">
      <div className="relative aspect-[9/16] overflow-hidden rounded-2xl border-4 border-fg">
        <Planet className="absolute inset-0" />
        <p className="absolute inset-x-3 top-1/4 rounded bg-white px-2 py-1 text-center text-[11px] font-bold leading-tight text-fg">
          POV: Saturn chose main character energy
        </p>
        <div className="absolute bottom-3 right-2 flex flex-col items-center gap-3 text-white">
          {[Heart, MessageCircle, Share2].map((I, i) => <I key={i} className="h-4 w-4" />)}
        </div>
        <div className="absolute bottom-3 left-3 right-9 text-white">
          <p className="text-[11px] font-semibold">@trendforgely</p>
          <p className="text-[10px] leading-snug">Brightest of the year, no telescope needed <b>#Space #NightSky #Saturn</b></p>
        </div>
      </div>
    </div>
  );
}

function Instagram() {
  return (
    <div className="mx-auto max-w-xs rounded-2xl border border-line bg-elevated">
      <div className="flex items-center gap-2 p-3">
        <Avatar className="h-7 w-7" />
        <span className="text-xs font-semibold">trendforgely</span>
        <span className="ml-auto text-muted">•••</span>
      </div>
      <Planet className="aspect-square" />
      <div className="p-3">
        <div className="mb-2 flex gap-3">
          <Heart className="h-5 w-5 fill-pink text-pink" />
          <MessageCircle className="h-5 w-5" />
          <Send className="h-5 w-5" />
          <Bookmark className="ml-auto h-5 w-5" />
        </div>
        <p className="text-xs"><b>2,481 likes</b></p>
        <p className="mt-1 text-xs leading-snug">
          <b>trendforgely</b> Saturn is putting on a show this weekend. Swipe for the exact time to look up. Save this for Saturday night!
          <span className="text-violet"> #saturn #astronomy #nightsky #stargazing #space</span>
        </p>
      </div>
    </div>
  );
}

function XThread() {
  const posts = [
    "1/ Saturn hits its brightest of the year this weekend. Here's everything you need to see it:",
    "2/ When: Saturday, about an hour after sunset. Look southeast.",
    "3/ No telescope needed — but binoculars will show its largest moon, Titan.",
  ];
  return (
    <div className="mx-auto max-w-sm space-y-0">
      {posts.map((t, i) => (
        <div key={i} className="relative flex gap-3 pb-4">
          {i < posts.length - 1 && <span className="absolute bottom-0 left-[15px] top-9 w-0.5 bg-line" />}
          <Avatar className="h-8 w-8" />
          <div className="min-w-0">
            <p className="text-xs"><b>TrendForgely</b> <span className="text-muted">@trendforgely · 2h</span></p>
            <p className="mt-0.5 text-sm leading-snug">{t}</p>
            <div className="mt-1.5 flex gap-6 text-muted">
              <MessageCircle className="h-3.5 w-3.5" /><Repeat2 className="h-3.5 w-3.5" /><Heart className="h-3.5 w-3.5" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function LinkedIn() {
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-line bg-elevated p-4">
      <div className="mb-3 flex items-center gap-2.5">
        <Avatar className="h-10 w-10" />
        <div>
          <p className="text-sm font-semibold">TrendForgely</p>
          <p className="text-[11px] text-muted">Content intelligence · 2h</p>
        </div>
      </div>
      <p className="text-sm leading-relaxed">
        Saturn is at its brightest this weekend — and it&apos;s a great reminder about timing.
        <br /><br />
        The best ideas aren&apos;t always new. They show up at the right moment.
        <br /><br />
        When did perfect timing make your work shine?
        <span className="text-violet"> #marketing #timing #creativity</span>
      </p>
      <div className="mt-3 flex items-center justify-between border-t border-line pt-2 text-xs text-muted">
        <span className="flex items-center gap-1"><ThumbsUp className="h-3.5 w-3.5 fill-violet text-violet" /> 384</span>
        <span>42 comments · 18 reposts</span>
      </div>
    </div>
  );
}

function Podcast() {
  const [playing, setPlaying] = useState(true);
  return (
    <div className="mx-auto max-w-md rounded-2xl bg-fg p-5 text-white">
      <div className="flex gap-4">
        <Planet className="h-20 w-20 shrink-0 rounded-xl" />
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-wider text-white/60">Episode 42</p>
          <p className="font-display text-base font-semibold leading-tight">Why Saturn Is Stealing the Sky This Weekend</p>
          <p className="mt-1 text-xs text-white/60">TrendForgely Talks · 14 min</p>
        </div>
      </div>
      <div className="mt-4 flex h-10 items-center gap-[3px]">
        {Array.from({ length: 48 }).map((_, i) => (
          <motion.span
            key={i}
            className={cn("w-1 rounded-full", i < 18 ? "bg-pink" : "bg-white/30")}
            animate={playing ? { height: [6, 8 + ((i * 37) % 28), 6] } : { height: 6 + ((i * 37) % 20) }}
            transition={{ duration: 1.2, repeat: playing ? Infinity : 0, delay: (i % 8) * 0.08 }}
          />
        ))}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <button onClick={() => setPlaying((p) => !p)} className="grid h-9 w-9 place-items-center rounded-full bg-white text-fg" aria-label={playing ? "Pause" : "Play"}>
          {playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
        </button>
        <ol className="space-y-0.5 text-[11px] text-white/80">
          <li>1. What makes this weekend special</li>
          <li>2. Where and when to look</li>
        </ol>
      </div>
    </div>
  );
}

function Blog() {
  return (
    <div className="mx-auto max-w-md overflow-hidden rounded-2xl border border-line bg-elevated">
      <Planet className="h-28" />
      <div className="p-5">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-violet">Astronomy · 4 min read</p>
        <h4 className="mt-1 font-display text-lg font-semibold leading-snug">How to See Saturn at Its Brightest This Weekend (No Telescope Needed)</h4>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Once a year, Saturn lines up perfectly with Earth and the Sun. This weekend is that moment — here&apos;s exactly
          when to step outside and where to look…
        </p>
      </div>
    </div>
  );
}

const VIEWS: Record<string, () => React.ReactNode> = {
  youtube: YouTube, tiktok: TikTok, instagram: Instagram, x: XThread, linkedin: LinkedIn, podcast: Podcast, blog: Blog,
};

export function PlatformPreview() {
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);

  useEffect(() => {
    if (!auto) return;
    const id = setInterval(() => setActive((a) => (a + 1) % PLATFORMS.length), 3200);
    return () => clearInterval(id);
  }, [auto]);

  const pick = (i: number) => {
    setAuto(false);
    setActive(i);
  };
  const p = PLATFORMS[active];
  const View = VIEWS[p.id];

  return (
    <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div>
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-violet">One topic, every platform</p>
        <h2 className="font-display text-4xl font-semibold tracking-tight">Written the way each platform actually works.</h2>
        <p className="mt-4 text-muted">
          Same trend — <span className="font-medium text-fg">“{TOPIC}”</span> — shaped for each feed&apos;s format, length and culture.
        </p>

        <div className="mt-8 space-y-1">
          {PLATFORMS.map((x, i) => {
            const on = i === active;
            return (
              <button
                key={x.id}
                onClick={() => pick(i)}
                onMouseEnter={() => pick(i)}
                className={cn("relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition", on ? "text-white" : "text-muted hover:text-fg")}
              >
                {on && <motion.span layoutId="pp-pill" className="absolute inset-0 rounded-xl bg-violet" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
                <x.icon className="relative h-4 w-4" />
                <span className="relative font-medium">{x.label}</span>
                <span className={cn("relative ml-auto text-xs", on ? "text-white/80" : "text-muted")}>{x.spec.len}</span>
                {on && auto && (
                  <motion.span
                    key={`bar-${active}`}
                    className="absolute bottom-0 left-3 right-3 h-0.5 origin-left rounded-full bg-white/60"
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 3.2, ease: "linear" }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="relative">
        <div className="rounded-3xl border border-line bg-surface p-5 sm:p-8">
          <div className="mb-5 flex flex-wrap gap-2">
            {[
              { I: Ruler, t: p.spec.len },
              { I: Tag, t: p.spec.tags },
              { I: Clock, t: p.spec.extra },
            ].map(({ I, t }) => (
              <span key={t} className="flex items-center gap-1.5 rounded-full border border-line bg-elevated px-2.5 py-1 text-[11px] text-muted">
                <I className="h-3 w-3 text-violet" /> {t}
              </span>
            ))}
          </div>
          <div className="min-h-[420px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 14, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.98 }}
                transition={{ duration: 0.3 }}
              >
                <View />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
