"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight, ChevronDown, Globe2, MapPin, RefreshCw, Search, Wand2, X, Flame, LayoutGrid, List, Clock, Layers, Radio, Newspaper, Eye, ThumbsUp, Play, KeyRound,
} from "lucide-react";
import { REGIONS } from "@/lib/trends/regions";
import type { Trend } from "@/lib/trends/fetch";
import { Badge, Card, Skeleton } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { cn, timeAgo } from "@/lib/utils";

type Data = {
  global: Trend[];
  local: Trend[];
  videos?: Trend[];
  search?: Trend[];
  region?: { code: string; name: string };
  sources?: { googleTrends: boolean; youtube: boolean };
};

const studioHref = (t: Trend) => `/studio?topic=${encodeURIComponent(t.title)}`;

/** Momentum 0–100. Uses real numbers when we have them (searches, views), else freshness. */
function heat(t: Trend) {
  if (t.searches) return Math.min(100, Math.round(28 + Math.log10(t.searches) * 14));
  if (t.views) return Math.min(100, Math.round(Math.log10(t.views) * 14));
  const hours = Math.max(0, (Date.now() - new Date(t.publishedAt).getTime()) / 36e5);
  return Math.round(100 * Math.pow(0.5, hours / 6));
}

const compact = (n: number) => new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);

/** "10K+ searches" / "1.2M views" / null */
function Signal({ t, className }: { t: Trend; className?: string }) {
  if (t.searches)
    return (
      <span className={cn("inline-flex items-center gap-1 font-medium tabular-nums", className)}>
        <Search className="h-3 w-3" /> {compact(t.searches)}+ searches
      </span>
    );
  if (t.views)
    return (
      <span className={cn("inline-flex items-center gap-1 font-medium tabular-nums", className)}>
        <Eye className="h-3 w-3" /> {compact(t.views)} views
      </span>
    );
  return null;
}

function HeatMeter({ value, light }: { value: number; light?: boolean }) {
  const bars = 5;
  const lit = Math.max(1, Math.ceil((value / 100) * bars));
  return (
    <span className="flex items-end gap-[2px]" title={`Freshness ${value}/100`}>
      {Array.from({ length: bars }).map((_, i) => (
        <span
          key={i}
          className={cn("w-[3px] rounded-full", i < lit ? (value > 60 ? "bg-pink" : "bg-violet") : light ? "bg-white/30" : "bg-line")}
          style={{ height: 4 + i * 2.5 }}
        />
      ))}
    </span>
  );
}

function Stat({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-elevated px-4 py-3">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-violet-soft text-violet"><Icon className="h-4 w-4" /></span>
      <div className="min-w-0">
        <p className="text-[11px] text-muted">{label}</p>
        <p className="truncate font-display text-lg font-semibold leading-tight">{value}</p>
      </div>
    </div>
  );
}

function FeaturedTrend({ t, onOpen }: { t: Trend; onOpen: () => void }) {
  return (
    <button onClick={onOpen} className="group relative block overflow-hidden rounded-3xl border border-line text-left md:col-span-2 md:row-span-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={t.imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
      <div className="absolute inset-0 bg-black/55 transition group-hover:bg-black/45" />
      <div className="relative flex h-full min-h-[380px] flex-col justify-end p-7 text-white">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Badge className="border-transparent bg-pink text-white"><Flame className="h-3 w-3" /> Hottest right now</Badge>
          <Badge className="border-white/20 bg-white/15 text-white">{t.category}</Badge>
          <HeatMeter value={heat(t)} light />
        </div>
        <h2 className="max-w-xl font-display text-2xl font-semibold leading-tight md:text-3xl">{t.title}</h2>
        {t.summary && <p className="mt-2 max-w-lg text-sm text-white/75">{t.summary}</p>}
        <p className="mt-2 flex flex-wrap items-center gap-3 text-xs text-white/70">
          <Signal t={t} className="rounded-full bg-white/15 px-2 py-0.5 text-white" />
          {t.source} · {timeAgo(t.publishedAt)} ago
        </p>
        <span className="mt-5 inline-flex w-fit items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-medium text-fg transition group-hover:bg-violet group-hover:text-white">
          <Wand2 className="h-4 w-4" /> Preview &amp; forge
        </span>
      </div>
    </button>
  );
}

function TrendTile({ t, i, onOpen }: { t: Trend; i: number; onOpen: () => void }) {
  return (
    <motion.button
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(i, 12) * 0.03 }}
      onClick={onOpen}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-elevated text-left transition hover:-translate-y-1 hover:border-violet hover:shadow-lift"
    >
      <div className="relative h-32 w-full overflow-hidden bg-surface">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={t.imageUrl} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        <Badge tone="neutral" className="absolute left-3 top-3 bg-white/90 backdrop-blur">{t.category}</Badge>
        <span className="absolute right-3 top-3 rounded-full bg-white/90 px-2 py-1 backdrop-blur"><HeatMeter value={heat(t)} /></span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-2 text-sm font-medium leading-snug">{t.title}</h3>
        {t.summary && <p className="mt-1.5 line-clamp-2 text-xs text-muted">{t.summary}</p>}
        <div className="mt-auto flex items-center justify-between pt-4 text-xs">
          {t.searches || t.views ? <Signal t={t} className="text-violet" /> : <span className="truncate text-muted">{t.source} · {timeAgo(t.publishedAt)}</span>}
          <span className="flex shrink-0 items-center gap-1 font-medium text-violet opacity-0 transition group-hover:opacity-100">
            <Wand2 className="h-3.5 w-3.5" /> Preview
          </span>
        </div>
      </div>
    </motion.button>
  );
}

function TrendRow({ t, i, onOpen }: { t: Trend; i: number; onOpen: () => void }) {
  return (
    <motion.button
      layout
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: Math.min(i, 15) * 0.02 }}
      onClick={onOpen}
      className="group flex w-full items-center gap-4 rounded-2xl border border-line bg-elevated p-3 text-left transition hover:border-violet hover:shadow-lift"
    >
      <span className="w-6 text-center font-display text-lg font-semibold text-fg/20">{i + 1}</span>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={t.imageUrl} alt="" loading="lazy" className="h-12 w-20 shrink-0 rounded-lg bg-surface object-cover" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{t.title}</p>
        <p className="mt-0.5 flex items-center gap-2 truncate text-xs text-muted">
          <Signal t={t} className="text-violet" /> {t.category} · {t.source} · {timeAgo(t.publishedAt)} ago
        </p>
      </div>
      <HeatMeter value={heat(t)} />
      <Wand2 className="h-4 w-4 shrink-0 text-muted transition group-hover:text-violet" />
    </motion.button>
  );
}

function PreviewDrawer({ t, onClose }: { t: Trend | null; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <AnimatePresence>
      {t && (
        <>
          <motion.div className="fixed inset-0 z-[70] bg-fg/20 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
            className="fixed inset-y-3 right-3 z-[80] flex w-[min(440px,calc(100vw-24px))] flex-col overflow-hidden rounded-3xl border border-line bg-elevated shadow-lift"
          >
            <div className="relative h-52 shrink-0 bg-surface">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={t.imageUrl} alt="" className="h-full w-full object-cover" />
              <button onClick={onClose} className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-fg backdrop-blur hover:bg-white" aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <Badge>{t.category}</Badge>
                <span className="flex items-center gap-1.5 text-xs text-muted"><HeatMeter value={heat(t)} /> {t.searches || t.views ? "Momentum" : "Freshness"} {heat(t)}</span>
              </div>
              <h2 className="font-display text-2xl font-semibold leading-tight">{t.title}</h2>
              <p className="mt-2 flex items-center gap-1.5 text-xs text-muted"><Clock className="h-3.5 w-3.5" /> {timeAgo(t.publishedAt)} ago · {t.channel ?? t.source}</p>
              {(t.searches || t.views) && (
                <div className="mt-4 grid grid-cols-3 gap-2">
                  {[
                    t.searches ? { l: "Searches", v: `${compact(t.searches)}+`, I: Search } : null,
                    t.views ? { l: "Views", v: compact(t.views), I: Eye } : null,
                    t.likes ? { l: "Likes", v: compact(t.likes), I: ThumbsUp } : null,
                    { l: "Momentum", v: String(heat(t)), I: Flame },
                  ]
                    .filter((m): m is { l: string; v: string; I: typeof Search } => m !== null)
                    .map((m) => (
                      <div key={m.l} className="rounded-xl border border-line bg-surface px-3 py-2">
                        <p className="flex items-center gap-1 text-[10px] text-muted"><m.I className="h-3 w-3" /> {m.l}</p>
                        <p className="font-display text-lg font-semibold">{m.v}</p>
                      </div>
                    ))}
                </div>
              )}
              <p className="mt-5 text-sm leading-relaxed text-fg/80">
                {t.summary || "Add your free Groq key to get an AI summary of why this is trending."}
              </p>
              <div className="mt-6 rounded-2xl border border-line bg-surface p-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Angles to try</p>
                <ul className="space-y-1.5 text-sm">
                  <li>• Explain it in 60 seconds</li>
                  <li>• What it means for your audience</li>
                  <li>• Hot take: is it overhyped?</li>
                </ul>
              </div>
            </div>
            <div className="flex gap-2 border-t border-line p-4">
              <a href={t.url} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-line px-4 text-sm hover:border-fg/30">
                Source <ArrowUpRight className="h-4 w-4" />
              </a>
              <Link href={studioHref(t)} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-violet text-sm font-medium text-white shadow-glow hover:bg-cyan">
                <Wand2 className="h-4 w-4" /> Forge this trend
              </Link>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

function Dashboard() {
  const params = useSearchParams();
  const router = useRouter();
  const q = params.get("q");
  const [region, setRegion] = useState("");
  const [data, setData] = useState<Data>();
  const [error, setError] = useState("");
  const [nonce, setNonce] = useState(0);
  const [search, setSearch] = useState(q ?? "");
  const [cat, setCat] = useState("All");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [regionOpen, setRegionOpen] = useState(false);
  const regionMenuRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<Trend | null>(null);
  const [loadedAt, setLoadedAt] = useState<Date>();

  useEffect(() => {
    try {
      setRegion(localStorage.getItem("tf-region") || "");
      setView((localStorage.getItem("tf-view") as "grid" | "list") || "grid");
    } catch {}
  }, []);

  useEffect(() => {
    if (!regionOpen) return;
    const close = (event: PointerEvent) => {
      if (!regionMenuRef.current?.contains(event.target as Node)) setRegionOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [regionOpen]);

  useEffect(() => {
    setData(undefined);
    setError("");
    setCat("All");
    const sp = new URLSearchParams();
    if (region) sp.set("region", region);
    if (q) sp.set("q", q);
    fetch(`/api/trends?${sp}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else {
          setData(d);
          setLoadedAt(new Date());
        }
      })
      .catch((e) => setError(String(e)));
  }, [region, q, nonce]);

  const save = (k: string, v: string) => {
    try {
      localStorage.setItem(k, v);
    } catch {}
  };

  const all = useMemo(() => (q ? data?.search : data?.global) ?? [], [q, data]);
  const cats = useMemo(() => {
    const m = new Map<string, number>();
    all.forEach((t) => m.set(t.category, (m.get(t.category) ?? 0) + 1));
    return [["All", all.length] as const, ...Array.from(m.entries())];
  }, [all]);
  const list = useMemo(() => {
    const f = cat === "All" ? all : all.filter((t) => t.category === cat);
    return [...f].sort((a, b) => heat(b) - heat(a));
  }, [all, cat]);
  const [featured, ...rest] = list;
  const loading = !data && !error;

  return (
    <div className="mx-auto min-w-0 max-w-7xl">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-1 flex items-center gap-2 text-xs font-medium text-muted">
            <span className="relative grid place-items-center">
              <span className="absolute h-2.5 w-2.5 animate-ping rounded-full bg-success/40" />
              <span className="h-1.5 w-1.5 rounded-full bg-success" />
            </span>
            {loadedAt ? `Live · updated ${loadedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "Connecting to radar…"}
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight">{q ? `“${q}”` : "Trend radar"}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              router.push(search.trim() ? `/dashboard?q=${encodeURIComponent(search.trim())}` : "/dashboard");
            }}
            className="flex h-10 items-center gap-2 rounded-xl border border-line bg-elevated px-3 focus-within:border-violet"
          >
            <Search className="h-4 w-4 text-muted" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search a topic…" className="w-40 bg-transparent text-sm outline-none placeholder:text-muted" />
            {q && (
              <button type="button" onClick={() => { setSearch(""); router.push("/dashboard"); }} className="text-muted hover:text-fg" aria-label="Clear">
                <X className="h-4 w-4" />
              </button>
            )}
          </form>
          {(() => {
            const selectedCode = region || data?.region?.code || "US";
            const selectedRegion = REGIONS.find((r) => r.code === selectedCode) ?? REGIONS.find((r) => r.code === "US")!;
            return (
              <div ref={regionMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setRegionOpen((open) => !open)}
                  aria-haspopup="listbox"
                  aria-expanded={regionOpen}
                  className={cn(
                    "flex h-10 min-w-[150px] items-center justify-between gap-3 rounded-xl border bg-elevated px-3 text-sm transition",
                    regionOpen ? "border-violet shadow-[0_0_0_3px_hsl(var(--violet)/.12)]" : "border-line hover:border-fg/20"
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Globe2 className="h-4 w-4 shrink-0 text-muted" />
                    <span className="truncate">{selectedRegion.name}</span>
                  </span>
                  <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted transition-transform", regionOpen && "rotate-180 text-violet")} />
                </button>
                {regionOpen && (
                  <div role="listbox" aria-label="Select region" className="absolute right-0 top-[calc(100%+0.5rem)] z-50 max-h-80 w-56 overflow-y-auto rounded-2xl border border-line bg-elevated p-1.5 shadow-lift">
                    {REGIONS.map((r) => {
                      const selected = r.code === selectedCode;
                      return (
                        <button
                          key={r.code}
                          type="button"
                          role="option"
                          aria-selected={selected}
                          onClick={() => {
                            setRegion(r.code);
                            save("tf-region", r.code);
                            setRegionOpen(false);
                          }}
                          className={cn(
                            "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition",
                            selected ? "bg-violet text-white" : "text-fg hover:bg-violet-soft hover:text-violet"
                          )}
                        >
                          <span>{r.name}</span>
                          {selected && <span className="text-xs text-white/80">Selected</span>}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}
          <div className="flex h-10 rounded-xl border border-line bg-elevated p-1">
            {([["grid", LayoutGrid], ["list", List]] as const).map(([v, I]) => (
              <button
                key={v}
                onClick={() => { setView(v); save("tf-view", v); }}
                className={cn("relative grid w-8 place-items-center rounded-lg", view === v ? "text-white" : "text-muted hover:text-fg")}
                aria-label={`${v} view`}
              >
                {view === v && <motion.span layoutId="view-pill" className="absolute inset-0 rounded-lg bg-violet" />}
                <I className="relative h-4 w-4" />
              </button>
            ))}
          </div>
          <Button variant="secondary" size="icon" onClick={() => setNonce((n) => n + 1)} aria-label="Refresh" className="h-10 w-10">
            <RefreshCw className={cn(loading && "animate-spin")} />
          </Button>
        </div>
      </div>

      {/* Stats strip */}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={Radio} label="Trends tracked" value={loading ? "…" : all.length} />
        <Stat icon={Layers} label="Top category" value={loading ? "…" : [...cats].slice(1).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "—"} />
        <Stat icon={Flame} label="Freshest story" value={loading || !featured ? "…" : `${timeAgo(featured.publishedAt)} ago`} />
        <Stat
          icon={data?.sources?.googleTrends ? Search : Newspaper}
          label={data?.sources?.googleTrends ? "Searches tracked" : "Sources"}
          value={loading ? "…" : data?.sources?.googleTrends ? `${compact(all.reduce((n, t) => n + (t.searches ?? 0), 0))}+` : new Set(all.map((t) => t.source)).size}
        />
      </div>

      {/* Category chips */}
      {!loading && cats.length > 2 && (
        <div className="mb-6 flex flex-wrap gap-2">
          {cats.map(([c, n]) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={cn("relative flex shrink-0 items-center gap-2 rounded-full border px-4 py-1.5 text-sm transition", cat === c ? "border-transparent text-white" : "border-line bg-elevated text-muted hover:text-fg")}
            >
              {cat === c && <motion.span layoutId="cat-pill" className="absolute inset-0 rounded-full bg-fg" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
              <span className="relative">{c}</span>
              <span className={cn("relative rounded-full px-1.5 text-[11px] tabular-nums", cat === c ? "bg-white/20" : "bg-surface")}>{n}</span>
            </button>
          ))}
        </div>
      )}

      {error && <Card className="mb-6 border-danger/30 p-4 text-sm text-danger">Couldn&apos;t load trends: {error}</Card>}

      <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
              <Skeleton className="h-[380px] md:col-span-2 md:row-span-2" />
              {Array.from({ length: 7 }).map((_, i) => <Skeleton key={i} className="h-60" />)}
            </div>
          ) : view === "grid" ? (
            <div className="grid auto-rows-auto gap-4 sm:grid-cols-2 md:grid-cols-3">
              {featured && <FeaturedTrend t={featured} onOpen={() => setOpen(featured)} />}
              {rest.map((t, i) => <TrendTile key={t.id} t={t} i={i} onOpen={() => setOpen(t)} />)}
            </div>
          ) : (
            <div className="space-y-2">
              {list.map((t, i) => <TrendRow key={t.id} t={t} i={i} onOpen={() => setOpen(t)} />)}
            </div>
          )}
          {!loading && list.length === 0 && <p className="text-muted">No trends found.</p>}

          {!q && !loading && (
            <section className="mt-10">
              <div className="mb-4 flex items-end justify-between">
                <div>
                  <h2 className="flex items-center gap-2 font-display text-xl font-semibold"><Play className="h-5 w-5 text-pink" /> Hit videos right now</h2>
                  <p className="text-sm text-muted">Most popular on YouTube{data?.region ? ` in ${data.region.name}` : ""}. Study what works, then remix it.</p>
                </div>
              </div>
              {data?.videos?.length ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {data.videos.map((v, i) => (
                    <motion.div key={v.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className="min-w-0">
                      <div className="group overflow-hidden rounded-2xl border border-line bg-elevated transition hover:-translate-y-1 hover:border-violet hover:shadow-lift">
                        <button onClick={() => setOpen(v)} className="relative block aspect-video w-full overflow-hidden bg-surface">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={v.imageUrl} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                          <span className="absolute left-2 top-2 rounded-md bg-black/75 px-1.5 py-0.5 font-display text-xs font-semibold text-white">#{i + 1}</span>
                          <span className="absolute inset-0 grid place-items-center opacity-0 transition group-hover:opacity-100">
                            <span className="grid h-11 w-11 place-items-center rounded-full bg-white text-fg"><Play className="h-5 w-5 fill-current" /></span>
                          </span>
                        </button>
                        <div className="p-3">
                          <p className="line-clamp-2 text-sm font-medium leading-snug">{v.title}</p>
                          <p className="mt-1 truncate text-xs text-muted">{v.channel}</p>
                          <div className="mt-3 flex items-center justify-between text-xs">
                            <span className="flex items-center gap-3 text-muted">
                              <span className="flex items-center gap-1"><Eye className="h-3 w-3" /> {compact(v.views ?? 0)}</span>
                              <span className="flex items-center gap-1"><ThumbsUp className="h-3 w-3" /> {compact(v.likes ?? 0)}</span>
                            </span>
                            <Link href={`/studio?topic=${encodeURIComponent(v.title)}&note=${encodeURIComponent(`Remix the angle of this hit video by ${v.channel}, but make it original.`)}`} className="flex items-center gap-1 font-medium text-violet hover:text-fg">
                              <Wand2 className="h-3.5 w-3.5" /> Remix
                            </Link>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-dashed border-line bg-surface p-5">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-soft text-violet"><KeyRound className="h-5 w-5" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">Connect YouTube to see hit videos</p>
                    <p className="text-xs text-muted">Add a free <code className="rounded bg-elevated px-1">YOUTUBE_API_KEY</code> to <code className="rounded bg-elevated px-1">.env.local</code> and restart the app.</p>
                  </div>
                  <a href="https://console.cloud.google.com/apis/library/youtube.googleapis.com" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-xl border border-line bg-elevated px-3 py-2 text-xs font-medium hover:border-violet">
                    Get a free key <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}
            </section>
          )}
        </div>

        {!q && (
          <aside className="space-y-4 xl:sticky xl:top-10 xl:self-start">
            <Card className="p-4">
              <div className="mb-2 flex items-center gap-2 px-2 pt-1">
                <MapPin className="h-4 w-4 text-violet" />
                <h2 className="text-sm font-medium">Near you{data?.region ? ` · ${data.region.name}` : ""}</h2>
              </div>
              {loading && <div className="space-y-2 p-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-xl" />)}</div>}
              {data?.local.map((t, i) => (
                <button key={t.id} onClick={() => setOpen(t)} className="group flex w-full items-start gap-3 rounded-xl px-2 py-2.5 text-left transition hover:bg-fg/[0.03]">
                  <span className="mt-0.5 font-display text-base font-semibold text-fg/20">{String(i + 1).padStart(2, "0")}</span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-sm font-medium">{t.title}</span>
                    <span className="mt-0.5 block text-xs text-muted">{t.source} · {timeAgo(t.publishedAt)} ago</span>
                  </span>
                </button>
              ))}
              {data && data.local.length === 0 && <p className="px-2 pb-2 text-sm text-muted">No local stories right now.</p>}
            </Card>
            <Link href="/studio?new=1" className="group block rounded-2xl bg-fg p-5 text-white transition hover:-translate-y-0.5 hover:shadow-lift">
              <p className="text-sm font-medium">Have your own idea?</p>
              <p className="mt-1 text-xs text-white/60">Skip the radar and forge any topic.</p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-white">
                <Wand2 className="h-3.5 w-3.5" /> New forge <ArrowUpRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </Link>
          </aside>
        )}
      </div>

      <PreviewDrawer t={open} onClose={() => setOpen(null)} />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense>
      <Dashboard />
    </Suspense>
  );
}
