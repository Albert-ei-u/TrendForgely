"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { Check, Download, FileText, Image as ImageIcon, Clapperboard, MousePointer2, Timer, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

/*
  "Four steps. Under a minute." — an auto-playing timeline. A stopwatch runs,
  the rail fills, and the stage shows a live mini-demo of the current step.
*/

const STEPS = [
  { id: "spot", title: "Spot", text: "Pick a live trend or type your own idea.", at: 0 },
  { id: "shape", title: "Shape", text: "Choose platforms, tone and add your own instructions.", at: 8 },
  { id: "forge", title: "Forge", text: "Texts, thumbnail, art and a short video, generated together.", at: 19 },
  { id: "ship", title: "Ship", text: "Export clean HD files and post everywhere.", at: 41 },
];
const STEP_MS = 3000;

function SpotStage() {
  const rows = ["Saturn at its brightest this weekend", "AI agents reshape desktop security", "Streaming giants reveal new name"];
  return (
    <div className="relative space-y-2">
      {rows.map((r, i) => (
        <motion.div
          key={r}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0, borderColor: i === 0 ? "hsl(var(--violet))" : "hsl(var(--line))" }}
          transition={{ delay: i * 0.12, borderColor: { delay: 1.3 } }}
          className="flex items-center justify-between rounded-xl border bg-elevated px-3 py-2.5 text-sm"
        >
          <span className="truncate">{r}</span>
          <span className="flex shrink-0 items-center gap-1 text-xs text-success"><TrendingUp className="h-3 w-3" /> {[88, 94, 81][i]}%</span>
        </motion.div>
      ))}
      <motion.span
        className="absolute"
        initial={{ left: "70%", top: "90%", opacity: 0 }}
        animate={{ left: "55%", top: "18%", opacity: 1, scale: [1, 1, 0.85, 1] }}
        transition={{ duration: 1.2, times: [0, 0.8, 0.9, 1] }}
      >
        <MousePointer2 className="h-5 w-5 fill-fg text-white" />
      </motion.span>
    </div>
  );
}

function ShapeStage() {
  const chips = ["YouTube", "TikTok", "Instagram", "X", "LinkedIn", "Blog"];
  const on = [0, 1, 2];
  const tones = ["Professional", "Funny", "Storytelling"];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {chips.map((c, i) => (
          <motion.span
            key={c}
            initial={{ backgroundColor: "hsl(var(--elevated))", color: "hsl(var(--fg))" }}
            animate={on.includes(i) ? { backgroundColor: "hsl(var(--violet))", color: "#fff" } : {}}
            transition={{ delay: 0.3 + on.indexOf(i) * 0.35 }}
            className="rounded-lg border border-line px-3 py-1.5 text-xs font-medium"
          >
            {c}
          </motion.span>
        ))}
      </div>
      <div className="flex gap-2">
        {tones.map((t, i) => (
          <motion.span
            key={t}
            animate={i === 2 ? { borderColor: "hsl(var(--violet))", color: "hsl(var(--violet))" } : {}}
            transition={{ delay: 1.6 }}
            className="rounded-full border border-line bg-elevated px-3 py-1 text-xs"
          >
            {t}
          </motion.span>
        ))}
      </div>
      <div className="rounded-xl border border-line bg-elevated px-3 py-2 text-xs text-muted">
        <motion.span initial={{ width: 0 }} animate={{ width: "auto" }} className="inline-block overflow-hidden whitespace-nowrap align-bottom" transition={{ delay: 1.9, duration: 0.9 }}>
          “Make it sound like a curious astronomer…”
        </motion.span>
      </div>
    </div>
  );
}

function ForgeStage() {
  const items = [
    { icon: FileText, label: "6 platform texts", d: 0 },
    { icon: ImageIcon, label: "Thumbnail + 2 art styles", d: 0.4 },
    { icon: Clapperboard, label: "Short video · 9:16", d: 0.8 },
  ];
  return (
    <div className="space-y-3">
      {items.map(({ icon: I, label, d }) => (
        <div key={label} className="rounded-xl border border-line bg-elevated p-3">
          <div className="mb-2 flex items-center gap-2 text-sm">
            <I className="h-4 w-4 text-violet" /> {label}
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: d + 1.4 }} className="ml-auto grid h-4 w-4 place-items-center rounded-full bg-success text-white">
              <Check className="h-2.5 w-2.5" strokeWidth={3} />
            </motion.span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-line">
            <motion.div className="h-full rounded-full bg-violet" initial={{ width: 0 }} animate={{ width: "100%" }} transition={{ delay: d, duration: 1.3, ease: "easeInOut" }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function ShipStage() {
  const files = ["saturn-copy.md", "saturn-thumbnail.jpg", "saturn-art-1.jpg", "saturn-short.mp4"];
  return (
    <div className="space-y-2">
      {files.map((f, i) => (
        <motion.div
          key={f}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.25 }}
          className="flex items-center gap-3 rounded-xl border border-line bg-elevated px-3 py-2.5 text-sm"
        >
          <Download className="h-4 w-4 text-violet" />
          <span className="font-mono text-xs">{f}</span>
          <span className="ml-auto text-[11px] text-success">Saved</span>
        </motion.div>
      ))}
    </div>
  );
}

const STAGES = [SpotStage, ShapeStage, ForgeStage, ShipStage];

export function Steps() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-120px" });
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!inView || paused) return;
    const id = setTimeout(() => setStep((s) => (s + 1) % STEPS.length), STEP_MS);
    return () => clearTimeout(id);
  }, [step, inView, paused]);

  const Stage = STAGES[step];
  const seconds = STEPS[step].at;

  return (
    <div ref={ref} className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center">
      <div>
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-elevated px-3 py-1.5 font-mono text-sm tabular-nums">
          <Timer className="h-4 w-4 text-violet" />
          0:{String(seconds).padStart(2, "0")}
          <span className="text-muted">/ 0:58</span>
        </div>
        <h2 className="font-display text-4xl font-semibold tracking-tight">Four steps. Under a minute.</h2>

        <ol className="relative mt-8" onMouseLeave={() => setPaused(false)}>
          {/* rail */}
          <span className="absolute bottom-6 left-[15px] top-6 w-0.5 bg-line" />
          <motion.span
            className="absolute left-[15px] top-6 w-0.5 origin-top bg-violet"
            animate={{ height: `calc(${(step / (STEPS.length - 1)) * 100}% - ${(step / (STEPS.length - 1)) * 48}px)` }}
            transition={{ duration: 0.5 }}
          />
          {STEPS.map((s, i) => {
            const done = i < step;
            const active = i === step;
            return (
              <li key={s.id}>
                <button
                  onClick={() => setStep(i)}
                  onMouseEnter={() => {
                    setPaused(true);
                    setStep(i);
                  }}
                  className="relative flex w-full gap-4 rounded-2xl py-3 pr-3 text-left"
                >
                  <span
                    className={cn(
                      "relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 text-xs font-semibold transition",
                      active && "scale-110 border-violet bg-violet text-white",
                      done && "border-violet bg-elevated text-violet",
                      !active && !done && "border-line bg-elevated text-muted"
                    )}
                  >
                    {done ? <Check className="h-4 w-4" /> : i + 1}
                  </span>
                  <span>
                    <span className={cn("block font-display text-lg font-semibold transition", !active && "text-fg/50")}>{s.title}</span>
                    <AnimatePresence initial={false}>
                      {active && (
                        <motion.span initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="block overflow-hidden text-sm text-muted">
                          {s.text}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="relative rounded-3xl border border-line bg-surface p-6 sm:p-8">
        <div className="mb-5 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-violet">Step {step + 1} · {STEPS[step].title}</span>
          <div className="flex gap-1">
            {STEPS.map((_, i) => (
              <span key={i} className="h-1 w-8 overflow-hidden rounded-full bg-line">
                {i === step && !paused && inView ? (
                  <motion.span key={`p${step}`} className="block h-full bg-violet" initial={{ width: 0 }} animate={{ width: "100%" }} transition={{ duration: STEP_MS / 1000, ease: "linear" }} />
                ) : (
                  <span className={cn("block h-full", i <= step ? "w-full bg-violet" : "w-0")} />
                )}
              </span>
            ))}
          </div>
        </div>
        <div className="min-h-[220px]">
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.25 }}>
              <Stage />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
