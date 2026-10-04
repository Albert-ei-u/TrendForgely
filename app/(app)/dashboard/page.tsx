"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowUpRight, Globe2, MapPin, RefreshCw, Search, Wand2, X, Flame } from "lucide-react";
import { REGIONS } from "@/lib/trends/regions";
import type { Trend } from "@/lib/trends/fetch";
import { Badge, Card, PageHeader, Skeleton } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { cn, timeAgo } from "@/lib/utils";

type Data = { global: Trend[]; local: Trend[]; search?: Trend[]; region?: { code: string; name: string } };

const studioHref = (t: Trend) => `/studio?topic=${encodeURIComponent(t.title)}`;

function FeaturedTrend({ t }: { t: Trend }) {
  return (
    <Link href={studioHref(t)} className="group relative block overflow-hidden rounded-3xl border border-line md:col-span-2 md:row-span-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={t.imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
      <div className="absolute inset-0 bg-black/55 transition group-hover:bg-black/45" />
      <div className="relative flex h-full min-h-[380px] flex-col justify-end p-7 text-white">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Badge className="border-transparent bg-pink text-white"><Flame className="h-3 w-3" /> Top trend</Badge>
          <Badge className="border-white/20 bg-white/15 text-white">{t.category}</Badge>
          <span className="text-xs text-white/70">{timeAgo(t.publishedAt)} ago · {t.source}</span>
        </div>
        <h2 className="max-w-xl font-display text-2xl font-semibold leading-tight md:text-3xl">{t.title}</h2>
        {t.summary && <p className="mt-2 max-w-lg text-sm text-white/75">{t.summary}</p>}
        <span className="mt-5 inline-flex w-fit items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-medium text-fg transition group-hover:bg-violet group-hover:text-white">
          <Wand2 className="h-4 w-4" /> Forge content
        </span>
      </div>
    </Link>
  );
}

function TrendTile({ t, i }: { t: Trend; i: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 12) * 0.04 }}>
      <Card className="group flex h-full flex-col overflow-hidden transition hover:-translate-y-1 hover:border-violet hover:shadow-lift">
        <div className="relative h-32 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={t.imageUrl} alt="" loading="lazy" className="h-full w-full object-cover opacity-80 transition duration-500 group-hover:scale-105 group-hover:opacity-100" />
          
          <Badge tone="neutral" className="absolute left-3 top-3 bg-white/90 backdrop-blur">{t.category}</Badge>
        </div>
        <div className="flex flex-1 flex-col p-4">
          <h3 className="line-clamp-2 text-sm font-medium leading-snug">{t.title}</h3>
          {t.summary && <p className="mt-1.5 line-clamp-2 text-xs text-muted">{t.summary}</p>}
          <div className="mt-auto flex items-center justify-between pt-4 text-xs">
            <a href={t.url} target="_blank" rel="noreferrer" className="flex min-w-0 items-center gap-1 truncate text-muted hover:text-fg">
              {t.source} · {timeAgo(t.publishedAt)} <ArrowUpRight className="h-3 w-3 shrink-0" />
            </a>
            <Link href={studioHref(t)} className="flex shrink-0 items-center gap-1 font-medium text-violet hover:text-fg">
              <Wand2 className="h-3.5 w-3.5" /> Forge
            </Link>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

function LocalRow({ t, i }: { t: Trend; i: number }) {
  return (
    <Link href={studioHref(t)} className="group flex items-start gap-4 rounded-xl px-3 py-3 transition hover:bg-fg/[0.03]">
      <span className="font-display text-lg font-semibold text-fg/15">{String(i + 1).padStart(2, "0")}</span>
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-sm font-medium group-hover:text-fg">{t.title}</p>
        <p className="mt-0.5 text-xs text-muted">{t.source} · {timeAgo(t.publishedAt)} ago</p>
      </div>
      <Wand2 className="mt-1 h-4 w-4 shrink-0 text-muted opacity-0 transition group-hover:text-cyan group-hover:opacity-100" />
    </Link>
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

  useEffect(() => {
    try {
      setRegion(localStorage.getItem("tf-region") || "");
    } catch {}
  }, []);

  useEffect(() => {
    setData(undefined);
    setError("");
    const sp = new URLSearchParams();
    if (region) sp.set("region", region);
    if (q) sp.set("q", q);
    fetch(`/api/trends?${sp}`)
      .then((r) => r.json())
      .then((d) => (d.error ? setError(d.error) : setData(d)))
      .catch((e) => setError(String(e)));
  }, [region, q, nonce]);

  const pickRegion = (code: string) => {
    setRegion(code);
    try {
      localStorage.setItem("tf-region", code);
    } catch {}
  };

  const list = q ? data?.search : data?.global;
  const [featured, ...rest] = list ?? [];

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title={q ? `“${q}”` : "Trend radar"} description={q ? "Stories from the last 7 days" : "What the internet is talking about right now"}>
        <div className="flex flex-wrap items-center gap-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              router.push(search.trim() ? `/dashboard?q=${encodeURIComponent(search.trim())}` : "/dashboard");
            }}
            className="flex h-10 items-center gap-2 rounded-xl border border-line bg-surface px-3"
          >
            <Search className="h-4 w-4 text-muted" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search a topic…" className="w-40 bg-transparent text-sm outline-none placeholder:text-muted" />
            {q && (
              <button type="button" onClick={() => { setSearch(""); router.push("/dashboard"); }} className="text-muted hover:text-fg">
                <X className="h-4 w-4" />
              </button>
            )}
          </form>
          <label className="flex h-10 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-sm">
            <Globe2 className="h-4 w-4 text-muted" />
            <select value={region || data?.region?.code || "US"} onChange={(e) => pickRegion(e.target.value)} className="bg-transparent outline-none [&>option]:bg-surface">
              {REGIONS.map((r) => (
                <option key={r.code} value={r.code}>{r.name}</option>
              ))}
            </select>
          </label>
          <Button variant="secondary" size="icon" onClick={() => setNonce((n) => n + 1)} aria-label="Refresh">
            <RefreshCw />
          </Button>
        </div>
      </PageHeader>

      {error && <Card className="mb-6 border-danger/30 p-4 text-sm text-danger">Couldn&apos;t load trends: {error}</Card>}

      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="grid auto-rows-auto gap-4 sm:grid-cols-2 md:grid-cols-3">
          {!list && !error && (
            <>
              <Skeleton className="h-[380px] md:col-span-2 md:row-span-2" />
              {Array.from({ length: 7 }).map((_, i) => <Skeleton key={i} className="h-60" />)}
            </>
          )}
          {featured && <FeaturedTrend t={featured} />}
          {rest.map((t, i) => <TrendTile key={t.id} t={t} i={i} />)}
          {list && list.length === 0 && <p className="text-muted">No trends found.</p>}
        </div>

        {!q && (
          <aside className="xl:sticky xl:top-10 xl:self-start">
            <Card className="p-4">
              <div className="mb-2 flex items-center gap-2 px-3 pt-1">
                <MapPin className="h-4 w-4 text-cyan" />
                <h2 className="text-sm font-medium">Near you{data?.region ? ` · ${data.region.name}` : ""}</h2>
              </div>
              {!data && !error && <div className="space-y-2 p-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-xl" />)}</div>}
              {data?.local.map((t, i) => <LocalRow key={t.id} t={t} i={i} />)}
              {data && data.local.length === 0 && <p className="px-3 pb-3 text-sm text-muted">No local stories right now.</p>}
            </Card>
            <Card className={cn("mt-4 border-violet/20 bg-violet-soft p-5")}>
              <p className="text-sm font-medium">Have your own idea?</p>
              <p className="mt-1 text-xs text-muted">Skip the radar and forge any topic.</p>
              <Link href="/studio" className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-violet hover:text-fg">
                <Wand2 className="h-3.5 w-3.5" /> Open Studio
              </Link>
            </Card>
          </aside>
        )}
      </div>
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
