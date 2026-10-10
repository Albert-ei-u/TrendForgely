"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

/*
  TrendForgely's own navigation icons. Drawn on a 24px grid, 1.8 stroke,
  rounded joins. Each has a small "alive" animation that plays when active.
*/

type IconProps = { active?: boolean; className?: string };

const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

/** Trends: a radar with a sweeping beam and a blip. */
export function RadarIcon({ active, className }: IconProps) {
  return (
    <svg {...base} className={cn("h-5 w-5", className)}>
      <circle cx="12" cy="12" r="8.5" opacity={0.35} />
      <circle cx="12" cy="12" r="4.5" opacity={0.6} />
      <motion.line
        x1="12" y1="12" x2="12" y2="3.5"
        animate={active ? { rotate: 360 } : { rotate: 45 }}
        transition={active ? { repeat: Infinity, duration: 2.4, ease: "linear" } : { duration: 0.4 }}
        style={{ transformOrigin: "12px 12px" }}
      />
      <motion.circle
        cx="16.5" cy="7.5" r="1.4" fill="currentColor" stroke="none"
        animate={active ? { opacity: [0.2, 1, 0.2] } : { opacity: 1 }}
        transition={{ repeat: active ? Infinity : 0, duration: 1.2 }}
      />
    </svg>
  );
}

/** Studio: an anvil with a spark popping off it. */
export function ForgeIcon({ active, className }: IconProps) {
  return (
    <svg {...base} className={cn("h-5 w-5", className)}>
      <path d="M4 10h12a4 4 0 0 1-4 4h-1v3h3v2.5H7V17h3v-3H8a4 4 0 0 1-4-4z" />
      <motion.g
        animate={active ? { y: [0, -1.5, 0], opacity: [0.6, 1, 0.6] } : { y: 0, opacity: 1 }}
        transition={{ repeat: active ? Infinity : 0, duration: 1.4 }}
      >
        <path d="M18.5 3.5v3M17 5h3" />
        <path d="M21 8.5l-1 1" />
      </motion.g>
    </svg>
  );
}

/** Library: stacked cards that fan out when active. */
export function StackIcon({ active, className }: IconProps) {
  return (
    <svg {...base} className={cn("h-5 w-5", className)}>
      <motion.rect x="5" y="3.5" width="14" height="4" rx="1.5" opacity={0.45} animate={{ y: active ? 2.5 : 3.5 }} />
      <motion.rect x="4" y="7.5" width="16" height="4" rx="1.5" opacity={0.7} animate={{ y: active ? 7 : 7.5 }} />
      <rect x="3" y="11.5" width="18" height="9" rx="2" />
      <path d="M7 16h6" />
    </svg>
  );
}

/** Community: three orbiting dots around a center. */
export function OrbitIcon({ active, className }: IconProps) {
  return (
    <svg {...base} className={cn("h-5 w-5", className)}>
      <circle cx="12" cy="12" r="2.6" />
      <ellipse cx="12" cy="12" rx="9" ry="4.5" opacity={0.45} />
      <motion.g
        animate={active ? { rotate: 360 } : { rotate: 0 }}
        transition={active ? { repeat: Infinity, duration: 6, ease: "linear" } : { duration: 0.4 }}
        style={{ transformOrigin: "12px 12px" }}
      >
        <circle cx="3" cy="12" r="1.5" fill="currentColor" stroke="none" />
        <circle cx="19.5" cy="9.5" r="1.5" fill="currentColor" stroke="none" />
        <circle cx="16" cy="16" r="1.5" fill="currentColor" stroke="none" />
      </motion.g>
    </svg>
  );
}

/** Export: a tray with an arrow launching out. */
export function LaunchIcon({ active, className }: IconProps) {
  return (
    <svg {...base} className={cn("h-5 w-5", className)}>
      <path d="M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4" />
      <motion.g animate={active ? { y: [0, -2, 0] } : { y: 0 }} transition={{ repeat: active ? Infinity : 0, duration: 1.2 }}>
        <path d="M12 15V4" />
        <path d="M8 8l4-4 4 4" />
      </motion.g>
    </svg>
  );
}

/** Niche Intel: a scope that locks onto a target. */
export function ScopeIcon({ active, className }: IconProps) {
  return (
    <svg {...base} className={cn("h-5 w-5", className)}>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
      <motion.circle
        cx="12" cy="12" r="3"
        animate={active ? { r: [3, 4.2, 3], opacity: [1, 0.6, 1] } : { r: 3, opacity: 1 }}
        transition={{ repeat: active ? Infinity : 0, duration: 1.6 }}
      />
      <circle cx="12" cy="12" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Plus that turns into a spark — for "New forge". */
export function NewForgeIcon({ className }: { className?: string }) {
  return (
    <svg {...base} strokeWidth={2.2} className={cn("h-5 w-5", className)}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}
