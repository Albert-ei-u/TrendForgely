"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight, ChevronDown, Clock, Eye, Flame, Heart, KeyRound, Lightbulb, MessageCircle, Search, Sparkles, Target, Timer, TrendingUp,
  Wand2, Rocket, Users, CalendarDays, Quote,
} from "lucide-react";
import { Badge, Card, Skeleton } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { REGIONS } from "@/lib/trends/regions";
import type { NicheData, NicheVideo } from "@/lib/trends/niche";
import type { StrategyReport } from "@/app/api/niche/route";
import { cn } from "@/lib/utils";

type Result = NicheData & { report: StrategyReport | null; aiEnabled: boolean };

const SUGGESTIONS = ["Home workouts", "Budget travel", "AI tools", "Personal finance for students", "Easy recipes", "Rwanda tech"];
const compact = (n: number) => new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
const mins = (s: number) => (s < 60 ? `${s}s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`);
const studio = (title: string, note: string) => `/studio?topic=${encodeURIComponent(title)}&note=${encodeURIComponent(note)}`;

/** Upload hour (UTC) shown in the visitor's local time. */
function localHour(utcHour: number) {
  const d = new Date();
  d.setUTCHours(utcHour, 0, 0, 0);
  return d.toLocaleTimeString([], { hour: "numeric" });
}

function Kpi({ icon: Icon, label, value, hint }: { icon: React.ElementType; label: string; value: React.ReactNode; hint?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-elevated p-4">
      <p className="flex items-center gap-1.5 text-[11px] text-muted"><Icon className="h-3.5 w-3.5 text-violet" /> {label}</p>
      <p className="mt-1 font-display text-xl font-semibold">{value}</p>
      {hint && <p className="text-[11px] text-muted">{hint}</p>}
    </div>
  );
}

function Bars({ rows, highlight }: { rows: { label: string; value: number; sub?: string }[]; highlight?: string | null }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="space-y-2">
      {rows.map((r, i) => (
        <div key={r.label} className="grid grid-cols-[120px_1fr_auto] items-center gap-3 text-xs">
          <span className={cn("truncate", r.label === highlight ? "font-semibold text-fg" : "text-muted")}>{r.label}</span>
          <div className="h-2.5 overflow-hidden rounded-full bg-surface">
            <motion.div
              className={cn("h-full rounded-full", r.label === highlight ? "bg-pink" : "bg-violet")}
              initial={{ width: 0 }}
              animate={{ width: `${(r.value / max) * 100}%` }}
              transition={{ duration: 0.8, delay: i * 0.05 }}
            />
          </div>
          <span className="w-16 text-right tabular-nums text-muted">{r.sub}</span>
        </div>
      ))}
    </div>
  );
}

function VideoCard({ v, badge }: { v: NicheVideo; badge?: React.ReactNode }) {
  return (
    <div className="group overflow-hidden rounded-2xl border border-line bg-elevated transition hover:-translate-y-1 hover:border-violet hover:shadow-lift">
      <a href={v.url} target="_blank" rel="noreferrer" className="relative block aspect-video overflow-hidden bg-surface">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={v.thumbnail} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        <span className="absolute bottom-2 right-2 rounded bg-black/75 px-1.5 text-[10px] text-white">{mins(v.durationSec)}</span>
        {badge}
      </a>
      <div className="p-3">
        <p className="line-clamp-2 text-sm font-medium leading-snug">{v.title}</p>
        <p className="mt-1 truncate text-xs text-muted">{v.channel}{v.subscribers ? ` · ${compact(v.subscribers)} subs` : ""}</p>
        <div className="mt-3 flex items-center justify-between text-xs">
          <span className="flex items-center gap-3 text-muted">
            <span className="flex items-center gap-1"><Eye className="h-3 w-3" /> {compact(v.views)}</span>
            <span className="flex items-center gap-1"><Heart className="h-3 w-3" /> {(v.engagement * 100).toFixed(1)}%</span>
          </span>
          <Link href={studio(v.title, `Use the strategy behind this video by ${v.channel}, but make it fully original.`)} className="flex items-center gap-1 font-medium text-violet hover:text-fg">
            <Wand2 className="h-3.5 w-3.5" /> Remix
          </Link>
        </div>
      </div>
    </div>
  );
}

const SCAN_STEPS = ["Searching top videos", "Reading stats & channel sizes", "Collecting viewer comments", "Writing your strategy report"];

function Scanning() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((x) => Math.min(SCAN_STEPS.length - 1, x + 1)), 1800);
    return () => clearInterval(id);
  }, []);
  return (
    <Card className="grid place-items-center px-6 py-16 text-center">
      <div className="relative mb-6 h-20 w-20">
        <span className="absolute inset-0 rounded-full border-2 border-line" />
        <motion.span className="absolute inset-0 rounded-full border-2 border-transparent border-t-violet" animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }} />
        <Target className="absolute inset-0 m-auto h-8 w-8 text-violet" />
      </div>
      <div className="space-y-2 text-sm">
        {SCAN_STEPS.map((s, j) => (
          <p key={s} className={cn("flex items-center justify-center gap-2 transition", j < i ? "text-success" : j === i ? "font-medium text-fg" : "text-muted/50")}>
            {j < i ? "✓" : j === i ? "•" : "○"} {s}
          </p>
        ))}
      </div>
    </Card>
  );
}

function Niche() {
  const params = useSearchParams();
  const router = useRouter();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [region, setRegion] = useState(params.get("region") ?? "US");
  const [regionOpen, setRegionOpen] = useState(false);
  const regionMenuRef = useRef<HTMLDivElement>(null);
  const [days, setDays] = useState(Number(params.get("days")) || 30);
  const [data, setData] = useState<Result>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ message: string; needsKey?: string }>();

  useEffect(() => {
    if (!regionOpen) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!regionMenuRef.current?.contains(event.target as Node)) setRegionOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [regionOpen]);

  const run = async (query = q, r = region, d = days) => {
    if (!query.trim()) return;
    router.replace(`/niche?q=${encodeURIComponent(query)}&region=${r}&days=${d}`);
    setLoading(true);
    setError(undefined);
    setData(undefined);
    try {
      const res = await fetch(`/api/niche?q=${encodeURIComponent(query)}&region=${r}&days=${d}`);
      const json = await res.json();
      if (!res.ok) setError({ message: json.error, needsKey: json.needsKey });
      else setData(json);
    } catch (e) {
      setError({ message: String(e) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (params.get("q")) run(params.get("q")!, params.get("region") ?? "US", Number(params.get("days")) || 30);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const s = data?.stats;
  const breakouts = (data?.videos ?? []).filter((v) => v.breakout && v.breakout > 1).sort((a, b) => (b.breakout ?? 0) - (a.breakout ?? 0)).slice(0, 4);

  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-6">
        <p className="mb-1 flex items-center gap-1.5 text-xs font-medium text-violet"><Target className="h-3.5 w-3.5" /> Niche Intel</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight">What&apos;s working in your field — and why</h1>
        <p className="mt-1 text-sm text-muted">Study the top videos in any niche, see the patterns behind them, and get original ideas built on what works.</p>
      </div>

      {/* Search */}
      <Card className="mb-8 p-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            run();
          }}
          className="flex flex-col gap-2 md:flex-row"
        >
          <div className="flex h-12 flex-1 items-center gap-2 rounded-xl bg-surface px-4 focus-within:ring-2 focus-within:ring-violet/30">
            <Search className="h-5 w-5 text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Your niche, e.g. “home workouts for busy moms”" className="h-full flex-1 bg-transparent outline-none placeholder:text-muted" />
          </div>
          <div ref={regionMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setRegionOpen((open) => !open)}
              aria-haspopup="listbox"
              aria-expanded={regionOpen}
              className={cn(
                "flex h-12 min-w-[170px] items-center justify-between gap-3 rounded-xl bg-surface px-3 text-left text-sm transition",
                regionOpen ? "ring-2 ring-violet/30" : "hover:bg-elevated"
              )}
            >
              <span className="truncate">{REGIONS.find((r) => r.code === region)?.name ?? "United States"}</span>
              <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted transition-transform", regionOpen && "rotate-180 text-violet")} />
            </button>
            {regionOpen && (
              <div role="listbox" aria-label="Select region" className="absolute left-0 top-[calc(100%+0.5rem)] z-50 max-h-80 w-full overflow-y-auto rounded-2xl border border-line bg-elevated p-1.5 shadow-lift">
                {REGIONS.map((r) => {
                  const selected = r.code === region;
                  return (
                    <button
                      key={r.code}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => { setRegion(r.code); setRegionOpen(false); }}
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
          <div className="flex h-12 rounded-xl bg-surface p-1 text-sm">
            {[7, 30, 90].map((d) => (
              <button type="button" key={d} onClick={() => setDays(d)} className={cn("relative rounded-lg px-3", days === d ? "text-white" : "text-muted hover:text-fg")}>
                {days === d && <motion.span layoutId="niche-days" className="absolute inset-0 rounded-lg bg-fg" />}
                <span className="relative">{d}d</span>
              </button>
            ))}
          </div>
          <Button type="submit" size="lg" className="h-12" loading={loading} disabled={!q.trim()}>
            <Sparkles /> Analyze
          </Button>
        </form>
        {!data && !loading && (
          <div className="mt-3 flex flex-wrap items-center gap-2 px-1 text-xs">
            <span className="text-muted">Try:</span>
            {SUGGESTIONS.map((x) => (
              <button key={x} onClick={() => { setQ(x); run(x); }} className="rounded-full border border-line px-3 py-1 text-muted transition hover:border-violet hover:text-violet">
                {x}
              </button>
            ))}
          </div>
        )}
      </Card>

      {loading && <Scanning />}

      {error && (
        error.needsKey === "youtube" ? (
          <Card className="flex flex-wrap items-center gap-4 border-dashed p-6">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-violet-soft text-violet"><KeyRound className="h-6 w-6" /></span>
            <div className="min-w-0 flex-1">
              <p className="font-medium">Connect YouTube to analyze niches</p>
              <p className="text-sm text-muted">Add a free <code className="rounded bg-surface px-1">YOUTUBE_API_KEY</code> to <code className="rounded bg-surface px-1">.env.local</code> and restart the app.</p>
            </div>
            <a href="https://console.cloud.google.com/apis/library/youtube.googleapis.com" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-xl border border-line px-4 py-2 text-sm font-medium hover:border-violet">
              Get a free key <ArrowUpRight className="h-4 w-4" />
            </a>
          </Card>
        ) : (
          <Card className="border-danger/30 p-4 text-sm text-danger">{error.message}</Card>
        )
      )}

      {/* Empty state: what you'll get */}
      {!data && !loading && !error && (
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { I: Flame, t: "Breakout videos", d: "Small channels getting far more views than their size — the strategies worth studying." },
            { I: Lightbulb, t: "Strategy report", d: "Hooks, formats and title patterns that win, plus what viewers ask for in comments." },
            { I: Rocket, t: "Original ideas", d: "Three video ideas built on the winning patterns, one click into the Studio." },
          ].map(({ I, t, d }, i) => (
            <motion.div key={t} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
              <Card className="h-full p-5">
                <span className="mb-3 grid h-10 w-10 place-items-center rounded-xl bg-violet-soft text-violet"><I className="h-5 w-5" /></span>
                <p className="font-medium">{t}</p>
                <p className="mt-1 text-sm text-muted">{d}</p>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      <AnimatePresence>
        {data && s && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
            {data.videos.length === 0 ? (
              <Card className="p-8 text-center text-sm text-muted">No videos found for “{data.query}” in the last {data.days} days. Try a broader niche or a longer range.</Card>
            ) : (
              <>
                {/* KPIs */}
                <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
                  <Kpi icon={Search} label="Videos analyzed" value={s.count} hint={`last ${data.days} days`} />
                  <Kpi icon={Eye} label="Median views" value={compact(s.medianViews)} />
                  <Kpi icon={Heart} label="Median engagement" value={`${(s.medianEngagement * 100).toFixed(1)}%`} hint="likes + comments ÷ views" />
                  <Kpi icon={Timer} label="Best length" value={s.bestLength ?? "—"} />
                  <Kpi icon={CalendarDays} label="Best upload day" value={s.bestDay ?? "—"} />
                  <Kpi icon={Clock} label="Most common upload" value={s.bestHourUtc != null ? localHour(s.bestHourUtc) : "—"} hint="your local time" />
                </div>

                {/* AI strategy report */}
                {data.report ? (
                  <Card className="overflow-hidden">
                    <div className="bg-violet p-6 text-white">
                      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-white/70"><Sparkles className="h-3.5 w-3.5" /> AI strategy report</p>
                      <p className="mt-2 max-w-3xl text-lg leading-snug">{data.report.summary}</p>
                    </div>
                    <div className="grid gap-px bg-line lg:grid-cols-3">
                      <div className="bg-elevated p-5">
                        <p className="mb-3 flex items-center gap-1.5 text-sm font-semibold"><Lightbulb className="h-4 w-4 text-violet" /> Winning hooks</p>
                        <div className="space-y-3">
                          {data.report.hooks.map((h) => (
                            <div key={h.pattern} className="rounded-xl bg-surface p-3">
                              <p className="text-sm font-medium">{h.pattern}</p>
                              <p className="mt-1 text-xs italic text-muted">“{h.example}”</p>
                              <p className="mt-1.5 text-xs">{h.why}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="space-y-5 bg-elevated p-5">
                        <div>
                          <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><TrendingUp className="h-4 w-4 text-violet" /> Formats that work</p>
                          <ul className="space-y-2 text-sm">
                            {data.report.formats.map((f) => <li key={f.name}><b>{f.name}</b> <span className="text-muted">— {f.why}</span></li>)}
                          </ul>
                        </div>
                        <div>
                          <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><Users className="h-4 w-4 text-violet" /> What viewers want</p>
                          <ul className="space-y-1.5 text-sm text-muted">{data.report.audienceWants.map((w) => <li key={w}>• {w}</li>)}</ul>
                        </div>
                        <div>
                          <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><Target className="h-4 w-4 text-pink" /> Gaps nobody fills yet</p>
                          <ul className="space-y-1.5 text-sm text-muted">{data.report.gaps.map((g) => <li key={g}>• {g}</li>)}</ul>
                        </div>
                      </div>
                      <div className="bg-elevated p-5">
                        <p className="mb-3 flex items-center gap-1.5 text-sm font-semibold"><Rocket className="h-4 w-4 text-violet" /> Your next 3 videos</p>
                        <div className="space-y-3">
                          {data.report.ideas.map((idea) => (
                            <Link key={idea.title} href={studio(idea.title, `${idea.angle} Format: ${idea.format}.`)} className="group block rounded-xl border border-line p-3 transition hover:border-violet hover:shadow-lift">
                              <p className="text-sm font-medium group-hover:text-violet">{idea.title}</p>
                              <p className="mt-1 text-xs text-muted">{idea.angle}</p>
                              <p className="mt-2 flex items-center justify-between text-[11px]">
                                <Badge tone="neutral">{idea.format}</Badge>
                                <span className="flex items-center gap-1 font-medium text-violet"><Wand2 className="h-3 w-3" /> Forge</span>
                              </p>
                            </Link>
                          ))}
                        </div>
                      </div>
                    </div>
                  </Card>
                ) : (
                  <Card className="flex items-center gap-3 border-dashed p-4 text-sm">
                    <Sparkles className="h-5 w-5 text-violet" />
                    <span className="text-muted">
                      {data.aiEnabled ? "The AI report couldn't be generated this time — the data below still shows the patterns." : "Add your free OPENROUTER_API_KEY to get the AI strategy report (hooks, gaps and original ideas). The numbers below already show what works."}
                    </span>
                  </Card>
                )}

                {/* Pattern charts */}
                <div className="grid gap-4 lg:grid-cols-3">
                  <Card className="p-5">
                    <p className="mb-1 text-sm font-semibold">Length vs. views</p>
                    <p className="mb-4 text-xs text-muted">Average views per length</p>
                    <Bars highlight={s.bestLength} rows={s.lengthBuckets.map((b) => ({ label: b.label, value: b.avgViews, sub: b.count ? `${compact(b.avgViews)} · ${b.count}` : "—" }))} />
                  </Card>
                  <Card className="p-5">
                    <p className="mb-1 text-sm font-semibold">Upload day vs. views</p>
                    <p className="mb-4 text-xs text-muted">Average views by day (UTC)</p>
                    <Bars highlight={s.bestDay} rows={s.weekdays.map((d) => ({ label: d.day, value: d.avgViews, sub: d.count ? compact(d.avgViews) : "—" }))} />
                  </Card>
                  <Card className="p-5">
                    <p className="mb-1 text-sm font-semibold">Title patterns</p>
                    <p className="mb-4 text-xs text-muted">Share of top videos using each</p>
                    <Bars rows={s.titleFeatures.map((f) => ({ label: f.label, value: f.share, sub: `${Math.round(f.share * 100)}%` }))} />
                  </Card>
                </div>

                {/* Breakouts */}
                {breakouts.length > 0 && (
                  <section>
                    <h2 className="flex items-center gap-2 font-display text-xl font-semibold"><Flame className="h-5 w-5 text-pink" /> Breakout videos</h2>
                    <p className="mb-4 text-sm text-muted">Reached far more people than the channel&apos;s size — proof the idea itself worked.</p>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      {breakouts.map((v) => (
                        <VideoCard key={v.id} v={v} badge={<span className="absolute left-2 top-2 rounded-md bg-pink px-1.5 py-0.5 text-[11px] font-semibold text-white">{v.breakout! >= 10 ? Math.round(v.breakout!) : v.breakout!.toFixed(1)}× channel size</span>} />
                      ))}
                    </div>
                  </section>
                )}

                {/* Top videos */}
                <section>
                  <h2 className="mb-4 font-display text-xl font-semibold">Top videos</h2>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {data.videos.slice(0, 12).map((v, i) => (
                      <VideoCard key={v.id} v={v} badge={<span className="absolute left-2 top-2 rounded-md bg-black/75 px-1.5 py-0.5 font-display text-xs font-semibold text-white">#{i + 1}</span>} />
                    ))}
                  </div>
                </section>

                {/* Tags + comments */}
                <div className="grid gap-4 lg:grid-cols-2">
                  {s.topTags.length > 0 && (
                    <Card className="p-5">
                      <p className="mb-3 text-sm font-semibold">Most-used tags</p>
                      <div className="flex flex-wrap gap-2">
                        {s.topTags.map((t) => (
                          <span key={t.tag} className="rounded-full border border-line px-3 py-1 text-xs">
                            {t.tag} <span className="text-muted">×{t.count}</span>
                          </span>
                        ))}
                      </div>
                    </Card>
                  )}
                  {data.comments.length > 0 && (
                    <Card className="p-5">
                      <p className="mb-3 flex items-center gap-1.5 text-sm font-semibold"><MessageCircle className="h-4 w-4 text-violet" /> What viewers are saying</p>
                      <div className="space-y-2">
                        {[...data.comments].sort((a, b) => b.likes - a.likes).slice(0, 5).map((c, i) => (
                          <p key={i} className="flex gap-2 rounded-xl bg-surface p-3 text-sm">
                            <Quote className="h-4 w-4 shrink-0 text-muted" />
                            <span className="min-w-0">{c.text} <span className="text-xs text-muted">· {compact(c.likes)} likes</span></span>
                          </p>
                        ))}
                      </div>
                    </Card>
                  )}
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function NichePage() {
  return (
    <Suspense>
      <Niche />
    </Suspense>
  );
}
