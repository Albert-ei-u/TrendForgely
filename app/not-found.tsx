"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, Wand2 } from "lucide-react";
import { Logo } from "@/components/logo";

// A "trend line" that crashes off a cliff — this page fell off the radar.
const LINE = "M0 150 C 60 140, 100 120, 150 126 S 230 90, 280 80 S 340 60, 360 58 L 362 200";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="mx-auto flex h-16 w-full max-w-5xl items-center px-5">
        <Logo />
      </header>
      <main className="grid flex-1 place-items-center px-5 pb-20 text-center">
        <div>
          <div className="relative mx-auto mb-6 h-48 w-full max-w-md">
            <svg viewBox="0 0 400 210" className="h-full w-full" aria-hidden>
              <line x1="0" y1="200" x2="400" y2="200" stroke="hsl(var(--line))" strokeWidth="2" />
              <motion.path
                d={LINE}
                fill="none"
                stroke="hsl(var(--violet))"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.6, ease: "easeInOut" }}
              />
              <motion.circle cx="362" cy="200" r="7" fill="hsl(var(--pink))" initial={{ scale: 0 }} animate={{ scale: [0, 1.6, 1] }} transition={{ delay: 1.6 }} />
            </svg>
            <span className="absolute left-0 top-0 font-display text-7xl font-bold tracking-tighter text-fg/10">404</span>
          </div>
          <h1 className="font-display text-3xl font-semibold tracking-tight">This page fell off the radar</h1>
          <p className="mx-auto mt-3 max-w-sm text-muted">It may have moved, or the link is wrong. Plenty of other things are trending though.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/" className="inline-flex h-11 items-center gap-2 rounded-xl border border-line px-5 text-sm font-medium hover:border-fg/30">
              <ArrowLeft className="h-4 w-4" /> Home
            </Link>
            <Link href="/dashboard" className="inline-flex h-11 items-center gap-2 rounded-xl bg-violet px-5 text-sm font-medium text-white shadow-glow hover:bg-cyan">
              <Wand2 className="h-4 w-4" /> See what&apos;s trending
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
