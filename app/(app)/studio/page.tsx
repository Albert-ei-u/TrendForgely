"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import {
  Play, Music2, Camera, Hash, FileText, Mic, Briefcase, ThumbsUp, Sparkles, Copy, RotateCw, Image as ImageIcon,
  Palette, Clapperboard, TrendingUp, Clock, Wand2, ArrowRight, Check, Smartphone, Square, Monitor, Layers,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, Card, CountUp, Segmented, Skeleton } from "@/components/ui/misc";
import { countAssets, loadProject, saveProject, setVideoBlob, type GeneratedText, type Project } from "@/lib/project";
import { getSaved, isUuid, newId, putProject } from "@/lib/library";
import { makeVideo, splitIntoCaptions, type Aspect } from "@/lib/video/makeVideo";
import { PostPreview } from "@/components/studio/post-preview";
import { cn, postJSON } from "@/lib/utils";

const PLATFORMS = [
  { id: "youtube", label: "YouTube", icon: Play },
  { id: "tiktok", label: "TikTok", icon: Music2 },
  { id: "instagram", label: "Instagram", icon: Camera },
  { id: "twitter", label: "X / Twitter", icon: Hash },
  { id: "blog", label: "Blog", icon: FileText },
  { id: "podcast", label: "Podcast", icon: Mic },
  { id: "linkedin", label: "LinkedIn", icon: Briefcase },
  { id: "facebook", label: "Facebook", icon: ThumbsUp },
];
const TONES = ["Professional", "Funny", "Inspirational", "Informative", "Conversational", "Sarcastic", "Storytelling", "Educational"];
const STYLES = [
  { id: "kawaii", label: "Kawaii" },
  { id: "realistic", label: "Real" },
  { id: "minimalist", label: "Minimal" },
  { id: "bold", label: "Bold" },
];
const ASPECTS: { id: Aspect; label: React.ReactNode }[] = [
  { id: "9:16", label: <><Smartphone className="h-3.5 w-3.5" /> 9:16</> },
  { id: "1:1", label: <><Square className="h-3.5 w-3.5" /> 1:1</> },
  { id: "16:9", label: <><Monitor className="h-3.5 w-3.5" /> 16:9</> },
];

const platformIcon = (id: string) => PLATFORMS.find((p) => p.id === id)?.icon ?? FileText;

function Section({ icon: Icon, title, children, action }: { icon: React.ElementType; title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="border-b border-line px-5 py-5 last:border-0">
      <div className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted">
        <Icon className="h-3.5 w-3.5" /> {title}
        <span className="ml-auto normal-case tracking-normal">{action}</span>
      </div>
      {children}
    </div>
  );
}

function Preview({ src, alt, className }: { src: string; alt: string; className?: string }) {
  return (
    <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className={cn("relative overflow-hidden rounded-xl border border-line", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} className="h-full w-full object-cover" />
      <span className="pointer-events-none absolute inset-0 grid select-none place-items-center font-display text-xl font-semibold text-white/70 [text-shadow:0_1px_6px_rgba(0,0,0,.35)] -rotate-12">
        TrendForgely
      </span>
    </motion.div>
  );
}

function Studio() {
  const params = useSearchParams();
  const [id, setId] = useState<string>();
  const [topic, setTopic] = useState("");
  const [platforms, setPlatforms] = useState<string[]>(["youtube", "tiktok", "instagram"]);
  const [tone, setTone] = useState("Conversational");
  const [instructions, setInstructions] = useState("");
  const [texts, setTexts] = useState<GeneratedText[]>([]);
  const [insights, setInsights] = useState<Project["insights"]>();
  const [thumbnail, setThumbnail] = useState<string>();
  const [variations, setVariations] = useState<string[]>([]);
  const [style, setStyle] = useState("kawaii");
  const [aspect, setAspect] = useState<Aspect>("9:16");
  const [video, setVideo] = useState<{ url: string; mimeType: string }>();
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [progress, setProgress] = useState(0);
  const [copied, setCopied] = useState("");
  const [preview, setPreview] = useState<Record<string, boolean>>({});
  const ready = useRef(false);

  const apply = (p: Project) => {
    setId(p.id);
    setTopic(p.topic);
    setTone(p.tone);
    setInstructions(p.instructions);
    setPlatforms(p.platforms);
    setTexts(p.texts);
    setInsights(p.insights);
    setThumbnail(p.thumbnail);
    setVariations(p.variations);
    if (p.aspect) setAspect(p.aspect as Aspect);
  };

  // Open from Library (?project=), from a trend (?topic=), or restore the session.
  useEffect(() => {
    (async () => {
      const pid = params.get("project");
      const fromTrend = params.get("topic");
      const session = loadProject();
      if (params.get("new")) {
        apply({ topic: "", tone: "Conversational", instructions: "", platforms: ["youtube", "tiktok", "instagram"], texts: [], variations: [] });
        setInsights(undefined);
        setVideo(undefined);
        setId(newId());
      } else if (pid) {
        const saved = await getSaved(pid).catch(() => undefined);
        if (saved) apply(saved);
      } else if (fromTrend && session?.topic !== fromTrend) {
        setTopic(fromTrend);
        setInstructions(params.get("note") ?? "");
        setId(newId());
      } else if (session) {
        apply(session);
        if (!session.id || !isUuid(session.id)) setId(newId());
      } else {
        setId(newId());
      }
      ready.current = true;
    })();
  }, [params]);

  useEffect(() => {
    if (!topic || insights) return;
    const t = setTimeout(() => postJSON<Project["insights"]>("/api/generate/insights", { topic }).then(setInsights).catch(() => {}), 900);
    return () => clearTimeout(t);
  }, [topic, insights]);

  const project: Project = { id, topic, tone, instructions, platforms, texts, insights, thumbnail, variations, aspect };

  // Persist to session (for Checkout) and Library.
  useEffect(() => {
    if (!ready.current || !topic) return;
    saveProject(project);
    if (id && countAssets(project) > 0) putProject({ ...project, id, updatedAt: "" }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topic, tone, instructions, platforms, texts, insights, thumbnail, variations, aspect, id]);

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy((b) => ({ ...b, [key]: true }));
    try {
      await fn();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy((b) => ({ ...b, [key]: false }));
    }
  };

  const genTexts = (only?: string) =>
    run(only ? `t-${only}` : "texts", async () => {
      const { results } = await postJSON<{ results: GeneratedText[] }>("/api/generate/text", {
        topic, platforms: only ? [only] : platforms, tone, instructions,
      });
      setTexts((prev) => (only ? prev.map((t) => (t.platform === only ? results[0] : t)) : results));
    });

  const genThumb = () =>
    run("thumb", async () => {
      const { image } = await postJSON<{ image: string }>("/api/generate/image", { topic, style: "thumbnail", aspect: "16:9" });
      setThumbnail(image);
    });

  const genVars = () =>
    run("vars", async () => {
      const out: string[] = [];
      for (let i = 0; i < 2; i++) {
        const { image } = await postJSON<{ image: string }>("/api/generate/image", { topic, style, aspect: "1:1", seed: Math.floor(Math.random() * 1e6) });
        out.push(image);
        setVariations([...out]);
      }
    });

  const genVideo = () =>
    run("video", async () => {
      let images = [thumbnail, ...variations].filter(Boolean) as string[];
      if (!images.length) {
        const { image } = await postJSON<{ image: string }>("/api/generate/image", { topic, style: "realistic", aspect });
        images = [image];
      }
      const script = texts.find((t) => t.text)?.text || topic;
      setProgress(0);
      const blob = await makeVideo({ images, captions: splitIntoCaptions(script, images.length), title: topic, aspect, watermark: true }, setProgress);
      if (video) URL.revokeObjectURL(video.url);
      setVideoBlob(blob);
      setVideo({ url: URL.createObjectURL(blob), mimeType: blob.type });
    });

  // One click: texts + thumbnail + variations (sequential images for free tiers).
  const forgeAll = async () => {
    await Promise.all([genTexts(), genThumb()]);
    await genVars();
    toast.success("Assets forged. Render a short video when you're ready.");
  };

  const assets = countAssets({ texts, thumbnail, variations, video });
  const anyBusy = Object.values(busy).some(Boolean);

  return (
    <div className="mx-auto max-w-7xl">
      {/* Topic bar */}
      <Card id="studio-top" className="relative mb-6 scroll-mt-6 overflow-hidden p-6">
        
        <div className="relative flex flex-col gap-4 md:flex-row md:items-center">
          <div className="min-w-0 flex-1">
            <p className="mb-1 text-xs font-medium uppercase tracking-wider text-muted">Forging</p>
            <input
              value={topic}
              onChange={(e) => { setTopic(e.target.value); setInsights(undefined); }}
              placeholder="Type any topic or pick one from Trends…"
              className="w-full bg-transparent font-display text-2xl font-semibold tracking-tight outline-none placeholder:text-muted/50 md:text-3xl"
            />
          </div>
          <div className="flex gap-2">
            <div className="rounded-xl border border-line bg-bg/60 px-4 py-2.5">
              <p className="flex items-center gap-1 text-[11px] text-muted"><TrendingUp className="h-3 w-3" /> Viral potential</p>
              <p className="font-display text-xl font-semibold text-gradient">{insights ? <CountUp value={insights.score} suffix="%" /> : topic ? "…" : "—"}</p>
            </div>
            <div className="hidden rounded-xl border border-line bg-bg/60 px-4 py-2.5 sm:block">
              <p className="flex items-center gap-1 text-[11px] text-muted"><Clock className="h-3 w-3" /> Best time</p>
              <p className="font-display text-xl font-semibold">{insights?.bestUploadTime ?? "—"}</p>
            </div>
          </div>
        </div>
        {insights?.tags.length ? (
          <div className="relative mt-4 flex flex-wrap gap-1.5">
            {insights.tags.map((t) => <Badge key={t} tone="cyan">{t}</Badge>)}
          </div>
        ) : null}
      </Card>

      {/* Progress */}
      {(() => {
        const steps = [
          { label: "Topic", done: !!topic, target: "top" },
          { label: "Platforms", done: platforms.length > 0, target: "controls" },
          { label: "Copy", done: texts.some((t) => t.text), target: "copy" },
          { label: "Visuals", done: !!thumbnail || variations.length > 0, target: "visuals" },
          { label: "Video", done: !!video, target: "visuals" },
          { label: "Export", done: false, target: "export" },
        ];
        const current = steps.findIndex((s) => !s.done);
        return (
          <div className="mb-6 flex items-center gap-1 overflow-x-auto rounded-2xl border border-line bg-elevated p-1.5">
            {steps.map((s, i) => (
              <button
                key={s.label}
                onClick={() =>
                  s.target === "export"
                    ? assets > 0 && (window.location.href = "/checkout")
                    : document.getElementById(`studio-${s.target}`)?.scrollIntoView({ behavior: "smooth", block: "start" })
                }
                className={cn(
                  "relative flex flex-1 shrink-0 items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition",
                  i === current ? "text-white" : s.done ? "text-fg" : "text-muted hover:text-fg"
                )}
              >
                {i === current && <motion.span layoutId="studio-step" className="absolute inset-0 rounded-xl bg-violet" />}
                <span
                  className={cn(
                    "relative grid h-5 w-5 place-items-center rounded-full text-[10px]",
                    s.done ? "bg-success text-white" : i === current ? "bg-white/25" : "bg-surface"
                  )}
                >
                  {s.done ? <Check className="h-3 w-3" strokeWidth={3} /> : i + 1}
                </span>
                <span className="relative">{s.label}</span>
              </button>
            ))}
          </div>
        );
      })()}

      {!topic && (
        <p className="mb-6 text-sm text-muted">
          No topic yet — <Link href="/dashboard" className="text-violet hover:underline">browse live trends</Link> or type your own above.
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        {/* Controls */}
        <Card id="studio-controls" className="h-fit scroll-mt-6 lg:sticky lg:top-10">
          <Section icon={Layers} title="Platforms" action={<span className="text-[11px]">{platforms.length} selected</span>}>
            <div className="grid grid-cols-4 gap-2">
              {PLATFORMS.map((p) => {
                const on = platforms.includes(p.id);
                return (
                  <button
                    key={p.id}
                    title={p.label}
                    onClick={() => setPlatforms((c) => (on ? c.filter((x) => x !== p.id) : [...c, p.id]))}
                    className={cn(
                      "relative flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border text-[10px] transition",
                      on ? "border-violet/60 bg-violet-soft text-fg" : "border-line text-muted hover:border-fg/20 hover:text-fg"
                    )}
                  >
                    {on && <Check className="absolute right-1 top-1 h-3 w-3 text-violet" />}
                    <p.icon className="h-4 w-4" />
                    <span className="truncate">{p.label.split(" ")[0]}</span>
                  </button>
                );
              })}
            </div>
          </Section>
          <Section icon={Palette} title="Tone">
            <div className="flex flex-wrap gap-1.5">
              {TONES.map((t) => (
                <button
                  key={t}
                  onClick={() => setTone(t)}
                  className={cn("rounded-lg border px-2.5 py-1 text-xs transition", tone === t ? "border-cyan/50 bg-cyan-soft text-fg" : "border-line text-muted hover:text-fg")}
                >
                  {t}
                </button>
              ))}
            </div>
          </Section>
          <Section icon={Wand2} title="Instructions">
            <textarea
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              rows={3}
              placeholder="e.g. Sound like a Gen Z expert, end with a newsletter CTA…"
              className="w-full resize-none rounded-xl border border-line bg-bg/60 p-3 text-sm outline-none placeholder:text-muted/60 focus:border-violet/50"
            />
          </Section>
          <div className="p-5">
            <Button size="lg" className="w-full" onClick={forgeAll} loading={busy.texts || busy.thumb || busy.vars} disabled={!topic || !platforms.length || anyBusy}>
              <Sparkles /> Forge everything
            </Button>
            <p className="mt-2 text-center text-[11px] text-muted">Texts, thumbnail & art in one go</p>
          </div>
        </Card>

        {/* Canvas */}
        <div className="min-w-0 space-y-6">
          {/* Texts */}
          <div id="studio-copy" className="scroll-mt-6">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">Copy</h2>
              {texts.length > 0 && (
                <Button variant="ghost" size="sm" onClick={() => genTexts()} loading={busy.texts}>
                  <RotateCw /> Rewrite all
                </Button>
              )}
            </div>
            {busy.texts && !texts.length ? (
              <div className="grid gap-4 md:grid-cols-2">{platforms.slice(0, 4).map((p) => <Skeleton key={p} className="h-56" />)}</div>
            ) : texts.length === 0 ? (
              <Card className="grid h-40 place-items-center border-dashed text-sm text-muted">Your platform-ready copy will appear here.</Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                <AnimatePresence>
                  {texts.map((t) => {
                    const Icon = platformIcon(t.platform);
                    const len = t.text?.length ?? 0;
                    return (
                      <motion.div key={t.platform} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                        <Card className="flex h-full flex-col">
                          <div className="flex items-center gap-2 border-b border-line px-4 py-3">
                            <Icon className="h-4 w-4 text-violet" />
                            <span className="text-sm font-medium">{t.label}</span>
                            <div className="ml-auto flex items-center">
                              <div className="mr-1 flex rounded-lg border border-line p-0.5 text-[11px]">
                                {(["Edit", "Preview"] as const).map((m) => {
                                  const on = (m === "Preview") === !!preview[t.platform];
                                  return (
                                    <button
                                      key={m}
                                      onClick={() => setPreview((p) => ({ ...p, [t.platform]: m === "Preview" }))}
                                      className={cn("rounded-md px-2 py-0.5 transition", on ? "bg-fg text-white" : "text-muted hover:text-fg")}
                                    >
                                      {m}
                                    </button>
                                  );
                                })}
                              </div>
                              <Button
                                variant="ghost" size="icon" aria-label="Copy"
                                onClick={() => { navigator.clipboard.writeText(t.text ?? ""); setCopied(t.platform); setTimeout(() => setCopied(""), 1500); }}
                              >
                                {copied === t.platform ? <Check className="text-success" /> : <Copy />}
                              </Button>
                              <Button variant="ghost" size="icon" aria-label="Regenerate" onClick={() => genTexts(t.platform)} loading={busy[`t-${t.platform}`]}>
                                {!busy[`t-${t.platform}`] && <RotateCw />}
                              </Button>
                            </div>
                          </div>
                          {t.error ? (
                            <p className="p-4 text-sm text-danger">{t.error}</p>
                          ) : preview[t.platform] ? (
                            <div className="flex-1 bg-surface/60">
                              <PostPreview platform={t.platform} text={t.text ?? ""} image={thumbnail || variations[0]} topic={topic} />
                            </div>
                          ) : (
                            <textarea
                              value={t.text}
                              onChange={(e) => setTexts((all) => all.map((x) => (x.platform === t.platform ? { ...x, text: e.target.value } : x)))}
                              rows={9}
                              className="flex-1 resize-y bg-transparent p-4 text-sm leading-relaxed text-fg/90 outline-none"
                            />
                          )}
                          <div className="flex items-center gap-2 px-4 pb-3">
                            <div className="h-1 flex-1 overflow-hidden rounded-full bg-line">
                              <div className={cn("h-full rounded-full", len > t.maxChars ? "bg-danger" : "bg-violet")} style={{ width: `${Math.min(100, (len / t.maxChars) * 100)}%` }} />
                            </div>
                            <span className={cn("text-[11px]", len > t.maxChars ? "text-danger" : "text-muted")}>{len}/{t.maxChars}</span>
                          </div>
                        </Card>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}
          </div>

          {/* Visuals */}
          <div id="studio-visuals" className="grid scroll-mt-6 gap-4 xl:grid-cols-3">
            <Card className="p-4">
              <div className="mb-3 flex items-center gap-2 text-sm font-medium"><ImageIcon className="h-4 w-4 text-violet" /> Thumbnail</div>
              {busy.thumb ? <Skeleton className="aspect-video" /> : thumbnail ? <Preview src={thumbnail} alt="Thumbnail" className="aspect-video" /> : (
                <div className="grid aspect-video place-items-center rounded-xl border border-dashed border-line text-xs text-muted">16:9 cover image</div>
              )}
              <Button variant="secondary" className="mt-3 w-full" onClick={genThumb} loading={busy.thumb} disabled={!topic}>
                <Sparkles /> {thumbnail ? "Regenerate" : "Generate"}
              </Button>
            </Card>

            <Card className="p-4">
              <div className="mb-3 flex items-center gap-2 text-sm font-medium"><Palette className="h-4 w-4 text-pink" /> Art variations</div>
              <Segmented value={style} options={STYLES} onChange={setStyle} className="mb-3" />
              <div className="grid grid-cols-2 gap-2">
                {[0, 1].map((i) =>
                  variations[i] ? <Preview key={i} src={variations[i]} alt="" className="aspect-square" />
                    : busy.vars ? <Skeleton key={i} className="aspect-square" />
                    : <div key={i} className="aspect-square rounded-xl border border-dashed border-line" />
                )}
              </div>
              <Button variant="secondary" className="mt-3 w-full" onClick={genVars} loading={busy.vars} disabled={!topic}>
                <Sparkles /> Generate {STYLES.find((s) => s.id === style)?.label}
              </Button>
            </Card>

            <Card className="p-4">
              <div className="mb-3 flex items-center gap-2 text-sm font-medium"><Clapperboard className="h-4 w-4 text-cyan" /> Short video</div>
              <Segmented value={aspect} options={ASPECTS} onChange={setAspect} className="mb-3" />
              {video ? (
                <video src={video.url} controls className="max-h-72 w-full rounded-xl border border-line bg-black" />
              ) : busy.video ? (
                <div className="grid h-40 place-items-center rounded-xl border border-line">
                  <div className="w-2/3">
                    <div className="h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full bg-violet transition-all" style={{ width: `${progress * 100}%` }} /></div>
                    <p className="mt-2 text-center text-xs text-muted">Rendering {Math.round(progress * 100)}%</p>
                  </div>
                </div>
              ) : (
                <div className="grid h-40 place-items-center rounded-xl border border-dashed border-line px-4 text-center text-xs text-muted">
                  Built from your thumbnail, art and script — in your browser.
                </div>
              )}
              <Button variant="secondary" className="mt-3 w-full" onClick={genVideo} loading={busy.video} disabled={!topic}>
                <Clapperboard /> {video ? "Re-render" : "Render video"}
              </Button>
            </Card>
          </div>
        </div>
      </div>

      {/* Export dock */}
      <AnimatePresence>
        {assets > 0 && (
          <motion.div initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }} className="fixed bottom-5 left-1/2 z-40 -translate-x-1/2 lg:left-[calc(50%+120px)]">
            <div className="flex items-center gap-4 rounded-2xl border border-line bg-elevated/90 py-2 pl-5 pr-2 shadow-2xl backdrop-blur-xl">
              <span className="text-sm"><span className="font-semibold text-gradient">{assets}</span> assets ready</span>
              <Link href="/checkout" className="inline-flex h-10 items-center gap-2 rounded-xl bg-fg px-4 text-sm font-medium text-bg hover:bg-white">
                Export <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function StudioPage() {
  return (
    <Suspense>
      <Studio />
    </Suspense>
  );
}
