"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

const CYCLE = 2.4; // seconds per "forge" loop
const STEPS = ["Warming up the forge", "Scanning what's trending", "Shaping your workspace"];
const WORD = "trendforgely";

/** The logo strokes draw themselves, the arrow launches, and the spark ignites, on a loop. */
function ForgeMark() {
  const reduce = useReducedMotion();
  const loop = reduce ? {} : { repeat: Infinity, repeatDelay: 0.2 };
  const draw = (delay: number) => ({
    initial: { pathLength: 0, opacity: 0 },
    animate: reduce ? { pathLength: 1, opacity: 1 } : { pathLength: [0, 1, 1, 0], opacity: [0, 1, 1, 0] },
    transition: { duration: CYCLE, times: [0, 0.35, 0.85, 1], delay, ease: "easeInOut" as const, ...loop },
  });

  return (
    <svg viewBox="0 0 32 32" className="h-20 w-20 overflow-visible" aria-hidden>
      <defs>
        <linearGradient id="bl-tile" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="hsl(var(--violet))" />
          <stop offset="100%" stopColor="hsl(var(--violet) / 0.75)" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="10" fill="url(#bl-tile)" />
      <rect x="1" y="1" width="30" height="30" rx="9" fill="none" stroke="white" strokeOpacity="0.18" />
      {/* light sweep across the tile */}
      {!reduce && (
        <motion.rect
          x="-12" y="-4" width="8" height="40" fill="white" opacity="0.18" transform="rotate(20 16 16)"
          animate={{ x: [-12, 40] }}
          transition={{ duration: CYCLE, ease: "easeInOut", repeat: Infinity, repeatDelay: 0.2 }}
          style={{ clipPath: "inset(0 round 10px)" }}
        />
      )}
      <g stroke="white" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <motion.path d="M10.5 24V13.5a3 3 0 0 1 3-3H15" {...draw(0)} />
        <motion.path d="M10.5 17.5h5.5" {...draw(0.12)} />
        <motion.path d="M15 10.5l4.5 0 3-3.5" {...draw(0.24)} />
        <motion.path d="M19.2 6.4h3.6v3.6" {...draw(0.38)} />
      </g>
      {/* spark ignites, then bursts */}
      <motion.circle
        cx="22" cy="22" r="2.4" fill="hsl(var(--pink))"
        style={{ transformOrigin: "22px 22px" }}
        animate={reduce ? {} : { scale: [0, 0, 1.6, 1, 1, 0] }}
        transition={{ duration: CYCLE, times: [0, 0.4, 0.5, 0.6, 0.85, 1], ...loop }}
      />
      {!reduce &&
        [0, 60, 120, 180, 240, 300].map((deg) => {
          const r = (deg * Math.PI) / 180;
          return (
            <motion.circle
              key={deg} cx="22" cy="22" r="0.8" fill="hsl(var(--pink))"
              animate={{ x: [0, 0, Math.cos(r) * 6], y: [0, 0, Math.sin(r) * 6], opacity: [0, 0, 1, 0] }}
              transition={{ duration: CYCLE, times: [0, 0.45, 0.6, 0.75], ...loop }}
            />
          );
        })}
    </svg>
  );
}

/** Full-screen branded loading screen. */
export function BrandLoader({ label }: { label?: string }) {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const messages = label ? [label, ...STEPS.slice(1)] : STEPS;

  useEffect(() => {
    const t = window.setInterval(() => setStep((s) => (s + 1) % messages.length), 1800);
    return () => window.clearInterval(t);
  }, [messages.length]);

  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden bg-bg px-6" role="status" aria-live="polite">
      {/* aurora + dot grid backdrop */}
      <div className="pointer-events-none absolute inset-0 [background-image:radial-gradient(hsl(var(--fg)/0.07)_1px,transparent_1px)] [background-size:24px_24px] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]" />
      <motion.div
        className="pointer-events-none absolute h-[28rem] w-[28rem] rounded-full bg-violet/20 blur-3xl"
        animate={reduce ? {} : { x: [-80, 60, -80], y: [-40, 30, -40] }}
        transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="pointer-events-none absolute h-80 w-80 rounded-full bg-pink/15 blur-3xl"
        animate={reduce ? {} : { x: [90, -50, 90], y: [50, -30, 50] }}
        transition={{ duration: 11, repeat: Infinity, ease: "easeInOut" }}
      />

      <div className="relative flex flex-col items-center">
        <motion.div
          initial={{ scale: 0.6, opacity: 0, rotate: -8 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 18 }}
          className="rounded-[26px] shadow-[0_20px_60px_-15px_hsl(var(--violet)/0.6)]"
        >
          <ForgeMark />
        </motion.div>

        <h1 className="mt-7 flex font-display text-3xl font-semibold tracking-tight" aria-label="TrendForgely">
          {WORD.split("").map((ch, i) => (
            <motion.span
              key={i}
              initial={{ y: 14, opacity: 0, filter: "blur(6px)" }}
              animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
              transition={{ delay: 0.15 + i * 0.04, duration: 0.4, ease: "easeOut" }}
              className={i >= 5 ? "text-violet" : undefined}
            >
              {ch}
            </motion.span>
          ))}
        </h1>

        <div className="mt-4 h-5 overflow-hidden text-sm text-muted">
          <AnimatePresence mode="wait">
            <motion.p
              key={step}
              initial={{ y: 12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -12, opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              {messages[step]}
              <span className="inline-flex w-4">
                {[0, 1, 2].map((d) => (
                  <motion.span key={d} animate={reduce ? {} : { opacity: [0.2, 1, 0.2] }} transition={{ duration: 1, repeat: Infinity, delay: d * 0.2 }}>.</motion.span>
                ))}
              </span>
            </motion.p>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
