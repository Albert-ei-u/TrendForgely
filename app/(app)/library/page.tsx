"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import {
  Trash2, Wand2, FileText, Image as ImageIcon, BadgeCheck, Search, LayoutGrid, List, FolderOpen, Users, Plus, ArrowRight, Layers, Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, Skeleton } from "@/components/ui/misc";
import { RadarIcon } from "@/components/icons";
import { deleteProject, listProjects, type SavedProject } from "@/lib/library";
import { cn, timeAgo } from "@/lib/utils";

type Tab = "all" | "drafts" | "exported";

const assetsOf = (p: SavedProject) => p.texts.filter((t) => t.text).length + (p.thumbnail ? 1 : 0) + p.variations.length;

function Cover({ p, className }: { p: SavedProject; className?: string }) {
  const src = p.thumbnail || p.variations[0];
  return (
    <div className={cn("relative overflow-hidden bg-violet-soft", className)}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
      ) : (
        <div className="grid h-full place-items-center p-4">
          <p className="line-clamp-3 text-center font-display text-sm font-semibold text-violet">{p.topic}</p>
        </div>
      )}
    </div>
  );
}

function EmptyState() {
  const starts = [
    { href: "/dashboard", icon: RadarIcon, title: "Start from a trend", text: "Pick something rising right now." },
    { href: "/community", icon: Users, title: "Use a proven format", text: "Explainers, hot takes, POV skits…" },
    { href: "/studio?new=1", icon: Plus, title: "Start blank", text: "Type any topic you like." },
  ];
  return (
    <div className="relative overflow-hidden rounded-3xl border border-dashed border-line bg-surface px-6 py-16 text-center">
      {/* stacked "ghost" project cards */}
      <div className="relative mx-auto mb-8 h-28 w-44">
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="absolute inset-0 rounded-2xl border border-line bg-elevated shadow-sm"
            initial={{ rotate: 0, y: 0 }}
            animate={{ rotate: (i - 1) * 8, y: i === 1 ? -6 : 0 }}
            transition={{ delay: 0.2 + i * 0.1, type: "spring" }}
          >
            <div className="m-3 h-12 rounded-lg bg-violet-soft" />
            <div className="mx-3 h-2 w-2/3 rounded bg-line" />
            <div className="mx-3 mt-1.5 h-2 w-1/3 rounded bg-line" />
          </motion.div>
        ))}
      </div>
      <h2 className="font-display text-2xl font-semibold">Your library is empty — for now</h2>
      <p className="mt-2 text-sm text-muted">Every project saves here automatically as you forge.</p>
      <div className="mx-auto mt-8 grid max-w-3xl gap-3 sm:grid-cols-3">
        {starts.map((s) => (
          <Link key={s.href} href={s.href} className="group rounded-2xl border border-line bg-elevated p-4 text-left transition hover:-translate-y-1 hover:border-violet hover:shadow-lift">
            <span className="mb-3 grid h-9 w-9 place-items-center rounded-xl bg-violet-soft text-violet"><s.icon className="h-5 w-5" /></span>
            <p className="flex items-center gap-1 text-sm font-medium">{s.title} <ArrowRight className="h-3.5 w-3.5 opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100" /></p>
            <p className="mt-0.5 text-xs text-muted">{s.text}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function LibraryPage() {
  const [items, setItems] = useState<SavedProject[]>();
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<Tab>("all");
  const [view, setView] = useState<"grid" | "list">("grid");

  useEffect(() => {
    listProjects().then(setItems).catch(() => setItems([]));
    try {
      setView((localStorage.getItem("tf-lib-view") as "grid" | "list") || "grid");
    } catch {}
  }, []);

  const remove = async (id: string) => {
    await deleteProject(id);
    setItems((all) => all?.filter((p) => p.id !== id));
    toast("Project deleted");
  };

  const counts = useMemo(() => {
    const all = items ?? [];
    return { all: all.length, drafts: all.filter((p) => !p.paid).length, exported: all.filter((p) => p.paid).length };
  }, [items]);

  const shown = useMemo(
    () =>
      (items ?? [])
        .filter((p) => (tab === "all" ? true : tab === "exported" ? p.paid : !p.paid))
        .filter((p) => p.topic.toLowerCase().includes(q.toLowerCase())),
    [items, tab, q]
  );

  const totalAssets = (items ?? []).reduce((n, p) => n + assetsOf(p), 0);

  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight">Library</h1>
          <p className="mt-1 text-sm text-muted">Everything you&apos;ve forged, saved on this device.</p>
        </div>
        <Link href="/studio?new=1"><Button><Plus /> New forge</Button></Link>
      </div>

      {items === undefined && <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-64" />)}</div>}

      {items && items.length === 0 && <EmptyState />}

      {items && items.length > 0 && (
        <>
          {/* Stats */}
          <div className="mb-6 grid grid-cols-3 gap-3">
            {[
              { icon: FolderOpen, label: "Projects", value: counts.all },
              { icon: Layers, label: "Assets forged", value: totalAssets },
              { icon: BadgeCheck, label: "Exported", value: counts.exported },
            ].map((s) => (
              <div key={s.label} className="flex items-center gap-3 rounded-2xl border border-line bg-elevated px-4 py-3">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-violet-soft text-violet"><s.icon className="h-4 w-4" /></span>
                <div>
                  <p className="text-[11px] text-muted">{s.label}</p>
                  <p className="font-display text-lg font-semibold tabular-nums">{s.value}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Toolbar */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex rounded-xl border border-line bg-elevated p-1 text-sm">
              {(["all", "drafts", "exported"] as const).map((t) => (
                <button key={t} onClick={() => setTab(t)} className={cn("relative rounded-lg px-3 py-1.5 capitalize", tab === t ? "text-white" : "text-muted hover:text-fg")}>
                  {tab === t && <motion.span layoutId="lib-tab" className="absolute inset-0 rounded-lg bg-fg" />}
                  <span className="relative">{t} <span className="opacity-60">{counts[t]}</span></span>
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <div className="flex h-10 items-center gap-2 rounded-xl border border-line bg-elevated px-3 focus-within:border-violet">
                <Search className="h-4 w-4 text-muted" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter projects…" className="w-44 bg-transparent text-sm outline-none placeholder:text-muted" />
              </div>
              <div className="flex h-10 rounded-xl border border-line bg-elevated p-1">
                {([["grid", LayoutGrid], ["list", List]] as const).map(([v, I]) => (
                  <button
                    key={v}
                    onClick={() => {
                      setView(v);
                      try { localStorage.setItem("tf-lib-view", v); } catch {}
                    }}
                    className={cn("relative grid w-8 place-items-center rounded-lg", view === v ? "text-white" : "text-muted hover:text-fg")}
                    aria-label={`${v} view`}
                  >
                    {view === v && <motion.span layoutId="lib-view" className="absolute inset-0 rounded-lg bg-violet" />}
                    <I className="relative h-4 w-4" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {shown.length === 0 && <p className="py-10 text-center text-sm text-muted">Nothing matches.</p>}

          {view === "grid" ? (
            <motion.div layout className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence>
                {shown.map((p) => (
                  <motion.div key={p.id} layout initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}>
                    <div className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-elevated transition hover:-translate-y-1 hover:border-violet hover:shadow-lift">
                      <Link href={`/studio?project=${p.id}`}><Cover p={p} className="aspect-video" /></Link>
                      {p.paid ? (
                        <Badge tone="success" className="absolute left-3 top-3 bg-white/95"><BadgeCheck className="h-3 w-3" /> Exported</Badge>
                      ) : (
                        <Badge tone="neutral" className="absolute left-3 top-3 bg-white/95">Draft</Badge>
                      )}
                      <button
                        onClick={() => remove(p.id)}
                        className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-lg bg-white/95 text-muted opacity-0 transition hover:text-danger group-hover:opacity-100"
                        aria-label="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <div className="flex flex-1 flex-col p-4">
                        <Link href={`/studio?project=${p.id}`} className="line-clamp-2 font-medium hover:text-violet">{p.topic}</Link>
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          <Badge tone="neutral"><FileText className="h-3 w-3" /> {p.texts.filter((t) => t.text).length}</Badge>
                          <Badge tone="neutral"><ImageIcon className="h-3 w-3" /> {(p.thumbnail ? 1 : 0) + p.variations.length}</Badge>
                          <Badge tone="neutral">{p.tone}</Badge>
                        </div>
                        <div className="mt-auto flex items-center justify-between pt-4 text-xs text-muted">
                          <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {timeAgo(p.updatedAt)} ago</span>
                          <Link href={`/studio?project=${p.id}`} className="flex items-center gap-1 font-medium text-violet opacity-0 transition group-hover:opacity-100">
                            <Wand2 className="h-3.5 w-3.5" /> Open
                          </Link>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          ) : (
            <div className="space-y-2">
              {shown.map((p) => (
                <div key={p.id} className="group flex items-center gap-4 rounded-2xl border border-line bg-elevated p-3 transition hover:border-violet hover:shadow-lift">
                  <Link href={`/studio?project=${p.id}`}><Cover p={p} className="h-14 w-24 shrink-0 rounded-lg" /></Link>
                  <Link href={`/studio?project=${p.id}`} className="min-w-0 flex-1">
                    <p className="truncate font-medium group-hover:text-violet">{p.topic}</p>
                    <p className="mt-0.5 text-xs text-muted">{assetsOf(p)} assets · {p.tone} · {timeAgo(p.updatedAt)} ago</p>
                  </Link>
                  {p.paid ? <Badge tone="success"><BadgeCheck className="h-3 w-3" /> Exported</Badge> : <Badge tone="neutral">Draft</Badge>}
                  <Button variant="ghost" size="icon" aria-label="Delete" onClick={() => remove(p.id)}><Trash2 /></Button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
