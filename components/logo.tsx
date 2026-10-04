"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

/*
  The mark: an "F" whose top bar breaks out into a rising trend arrow,
  with a spark where the arrow lands — "forging" a trend.
  On hover the arrow pushes forward and the spark flashes.
*/
export function LogoMark({ className, animate = true }: { className?: string; animate?: boolean }) {
  return (
    <motion.svg
      viewBox="0 0 32 32"
      className={cn("h-8 w-8 shrink-0", className)}
      aria-hidden
      initial="rest"
      whileHover={animate ? "hover" : undefined}
      animate="rest"
    >
      <rect width="32" height="32" rx="10" fill="hsl(var(--violet))" />
      {/* subtle inner cut for depth */}
      <rect x="1" y="1" width="30" height="30" rx="9" fill="none" stroke="white" strokeOpacity="0.14" />
      {/* stem + middle bar */}
      <path d="M10.5 24V13.5a3 3 0 0 1 3-3H15M10.5 17.5h5.5" stroke="white" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {/* top bar becomes a rising arrow */}
      <motion.g variants={{ rest: { x: 0, y: 0 }, hover: { x: 1.2, y: -1.2 } }} transition={{ type: "spring", stiffness: 400, damping: 15 }}>
        <path d="M15 10.5l4.5 0 3-3.5" stroke="white" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M19.2 6.4h3.6v3.6" stroke="white" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </motion.g>
      {/* spark */}
      <motion.circle
        cx="22"
        cy="22"
        r="2.4"
        fill="hsl(var(--pink))"
        variants={{ rest: { scale: 1 }, hover: { scale: [1, 1.6, 1] } }}
        transition={{ duration: 0.5 }}
        style={{ transformOrigin: "22px 22px" }}
      />
    </motion.svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("font-display text-[17px] font-semibold tracking-tight", className)}>
      trend<span className="text-violet">forgely</span>
    </span>
  );
}

export function Logo({ className, href = "/", compact = false }: { className?: string; href?: string; compact?: boolean }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2.5", className)} aria-label="TrendForgely home">
      <LogoMark />
      {!compact && <Wordmark />}
    </Link>
  );
}
