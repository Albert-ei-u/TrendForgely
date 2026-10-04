"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import { ArrowRight, Menu, X } from "lucide-react";
import { LogoMark, Wordmark } from "@/components/logo";
import { cn } from "@/lib/utils";

const LINKS = [
  { id: "features", label: "Features" },
  { id: "how", label: "How it works" },
  { id: "pricing", label: "Pricing" },
];

/*
  Floating pill navbar:
  - full width at the top, shrinks into a centered pill once you scroll
  - the highlight slides to whichever section you're reading (scroll-spy)
  - a thin progress line shows how far down the page you are
  - a live "N trends rising" chip from the real feed
*/
export function LandingNavbar() {
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState<number | null>(null);
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 200, damping: 30 });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Scroll-spy: highlight the section in the middle of the viewport.
  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((e) => e.isIntersecting);
        if (hit) setActive(hit.target.id);
        else if (window.scrollY < 200) setActive(null);
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    LINKS.forEach((l) => {
      const el = document.getElementById(l.id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    fetch("/api/trends")
      .then((r) => r.json())
      .then((d) => setCount((d.global ?? []).length + (d.local ?? []).length || null))
      .catch(() => {});
  }, []);

  const highlighted = hover ?? active;

  return (
    <>
      <motion.div className="fixed inset-x-0 top-0 z-[60] h-0.5 origin-left bg-violet" style={{ scaleX: progress }} />

      <header className="fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3">
        <motion.nav
          initial={false}
          animate={{
            maxWidth: scrolled ? 760 : 1152,
            paddingTop: scrolled ? 6 : 10,
            paddingBottom: scrolled ? 6 : 10,
          }}
          transition={{ type: "spring", stiffness: 260, damping: 30 }}
          className={cn(
            "flex w-full items-center gap-2 rounded-2xl border px-2.5 transition-colors duration-300",
            scrolled ? "border-line bg-elevated/85 shadow-lift backdrop-blur-xl" : "border-transparent bg-transparent"
          )}
        >
          <Link href="/" className="flex shrink-0 items-center gap-2 pl-1" aria-label="TrendForgely home">
            <LogoMark className={cn("transition-all", scrolled ? "h-7 w-7" : "h-8 w-8")} />
            <AnimatePresence initial={false}>
              {!scrolled && (
                <motion.span initial={{ opacity: 0, width: 0 }} animate={{ opacity: 1, width: "auto" }} exit={{ opacity: 0, width: 0 }} className="overflow-hidden whitespace-nowrap">
                  <Wordmark />
                </motion.span>
              )}
            </AnimatePresence>
          </Link>

          <div className="mx-auto hidden items-center md:flex" onMouseLeave={() => setHover(null)}>
            {LINKS.map((l) => (
              <a
                key={l.id}
                href={`#${l.id}`}
                onMouseEnter={() => setHover(l.id)}
                className={cn("relative rounded-xl px-4 py-2 text-sm transition-colors", highlighted === l.id ? "text-fg" : "text-muted")}
              >
                {highlighted === l.id && (
                  <motion.span layoutId="nav-hl" className="absolute inset-0 rounded-xl bg-fg/[0.06]" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
                )}
                <span className="relative">{l.label}</span>
                {active === l.id && <motion.span layoutId="nav-dot" className="absolute -bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-violet" />}
              </a>
            ))}
            <Link
              href="/about"
              onMouseEnter={() => setHover("about")}
              className={cn("relative rounded-xl px-4 py-2 text-sm transition-colors", hover === "about" ? "text-fg" : "text-muted")}
            >
              {hover === "about" && <motion.span layoutId="nav-hl" className="absolute inset-0 rounded-xl bg-fg/[0.06]" />}
              <span className="relative">About</span>
            </Link>
          </div>

          <div className="ml-auto flex items-center gap-2 md:ml-0">
            {count !== null && (
              <Link href="/dashboard" className="hidden items-center gap-2 rounded-xl border border-line bg-elevated px-3 py-2 text-xs text-muted transition hover:border-violet hover:text-fg lg:flex">
                <span className="relative grid place-items-center">
                  <span className="absolute h-2.5 w-2.5 animate-ping rounded-full bg-pink/40" />
                  <span className="h-1.5 w-1.5 rounded-full bg-pink" />
                </span>
                <span className="tabular-nums font-medium text-fg">{count}</span> trends rising
              </Link>
            )}
            <Link
              href="/dashboard"
              className="group inline-flex h-9 items-center gap-1.5 rounded-xl bg-violet px-4 text-sm font-medium text-white shadow-glow transition hover:bg-cyan active:scale-[0.97]"
            >
              Open app <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
            </Link>
            <button onClick={() => setOpen((o) => !o)} className="grid h-9 w-9 place-items-center rounded-xl text-muted hover:bg-fg/[0.05] md:hidden" aria-label="Menu">
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </motion.nav>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            className="fixed inset-x-3 top-20 z-50 rounded-2xl border border-line bg-elevated p-2 shadow-lift md:hidden"
          >
            {[...LINKS.map((l) => ({ href: `#${l.id}`, label: l.label })), { href: "/about", label: "About" }].map((l) => (
              <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="flex items-center justify-between rounded-xl px-4 py-3 text-sm hover:bg-fg/[0.04]">
                {l.label} <ArrowRight className="h-4 w-4 text-muted" />
              </a>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
