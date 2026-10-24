"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Check, Download, FileText, Image as ImageIcon, Clapperboard, Lock, ShieldCheck, PartyPopper, Wand2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, Card, PageHeader } from "@/components/ui/misc";
import { PLANS } from "@/lib/plans";
import { countAssets, getVideoBlob, loadProject, type Project } from "@/lib/project";
import { getSaved, markExportedLocally } from "@/lib/library";
import { useAuth } from "@/components/auth-provider";
import { downloadBlob, downloadUrl, extFromDataUrl, slug, textsAsFile } from "@/lib/download";
import { makeVideo, splitIntoCaptions, type Aspect } from "@/lib/video/makeVideo";
import { cn, postJSON } from "@/lib/utils";

function Checkout() {
  const params = useSearchParams();
  const router = useRouter();
  const { configured, user, credits, refreshCredits, refreshAccount } = useAuth();
  const [project, setProject] = useState<Project | null>(null);
  const [plan, setPlan] = useState("pack");
  const [paying, setPaying] = useState(false);
  const [paid, setPaid] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [rendering, setRendering] = useState(0);

  /** Accounts on: ask the server to spend a credit. Returns true when unlocked. */
  const unlock = async (projectId: string, quiet = false) => {
    const res = await fetch("/api/export", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectId }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setPaid(true);
      refreshCredits();
      refreshAccount();
      return true;
    }
    if (!quiet && res.status !== 402) toast.error(data.error || "Couldn't unlock your files.");
    return false;
  };

  useEffect(() => {
    const sessionId = params.get("session_id");
    const p = loadProject();
    setProject(p);
    if (params.get("canceled")) toast("Payment canceled — nothing was charged.");
    if (!sessionId) {
      if (p?.id) getSaved(p.id).then((s) => s?.paid && setPaid(true)).catch(() => {});
      return;
    }
    setVerifying(true);

    if (configured) {
      // Back from Stripe: the webhook grants credits within a few seconds. Retry until it lands.
      (async () => {
        const id = p?.id;
        for (let i = 0; i < 8 && id; i++) {
          if (await unlock(id, true)) {
            toast.success("Payment confirmed. Your files are unlocked!");
            setVerifying(false);
            return;
          }
          await new Promise((r) => setTimeout(r, 2000));
        }
        setVerifying(false);
        toast("Payment received — finishing up. Refresh in a moment if your files aren't unlocked yet.");
      })();
      return;
    }

    // Accounts not configured: verify with Stripe directly and remember locally.
    fetch(`/api/checkout?session_id=${encodeURIComponent(sessionId)}`)
      .then((r) => r.json())
      .then(async (d) => {
        if (d.error) throw new Error(d.error);
        if (!d.paid) throw new Error("Payment not completed yet.");
        setPaid(true);
        toast.success("Payment confirmed. Your files are unlocked!");
        const id = d.projectId || p?.id;
        if (id) await markExportedLocally(id).catch(() => {});
      })
      .catch((e) => toast.error(e.message))
      .finally(() => setVerifying(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, configured]);

  const pay = async () => {
    if (configured && !user) {
      router.push(`/login?next=${encodeURIComponent("/checkout")}`);
      return;
    }
    setPaying(true);
    try {
      const { url } = await postJSON<{ url: string }>("/api/checkout", { planId: plan, projectId: project?.id, topic: project?.topic });
      window.location.href = url;
    } catch (e) {
      toast.error((e as Error).message);
      setPaying(false);
    }
  };

  const useCredit = async () => {
    if (!project?.id) return;
    setUnlocking(true);
    if (await unlock(project.id)) toast.success("Unlocked with 1 credit.");
    setUnlocking(false);
  };

  const downloadVideo = async () => {
    if (!project) return;
    const images = [project.thumbnail, ...project.variations].filter(Boolean) as string[];
    if (!images.length) return toast.error("Generate images in the Studio first.");
    setRendering(0.01);
    try {
      const blob = await makeVideo(
        {
          images,
          captions: splitIntoCaptions(project.texts.find((t) => t.text)?.text || project.topic, images.length),
          title: project.topic,
          aspect: (project.aspect as Aspect) || "9:16",
          watermark: false,
        },
        setRendering
      );
      downloadBlob(blob, `${slug(project.topic)}.${blob.type.includes("mp4") ? "mp4" : "webm"}`);
    } finally {
      setRendering(0);
    }
  };

  const downloadAll = async () => {
    if (!project) return;
    const name = slug(project.topic);
    downloadBlob(textsAsFile(project), `${name}-copy.md`);
    if (project.thumbnail) downloadUrl(project.thumbnail, `${name}-thumbnail.${extFromDataUrl(project.thumbnail)}`);
    project.variations.forEach((v, i) => downloadUrl(v, `${name}-art-${i + 1}.${extFromDataUrl(v)}`));
  };

  if (!project || !project.topic) {
    return (
      <div className="mx-auto grid max-w-md place-items-center py-24 text-center">
        {verifying ? <Loader2 className="h-8 w-8 animate-spin text-violet" /> : (
          <>
            <Wand2 className="mb-4 h-10 w-10 text-muted" />
            <h1 className="font-display text-2xl font-semibold">Nothing to export yet</h1>
            <p className="mt-2 text-sm text-muted">Forge some content in the Studio, then come back here.</p>
            <Link href="/studio" className="mt-6"><Button>Open Studio</Button></Link>
          </>
        )}
      </div>
    );
  }

  const assets = countAssets({ ...project, video: getVideoBlob() ? { url: "", mimeType: "" } : undefined });
  const texts = project.texts.filter((t) => t.text);

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title={paid ? "Your files are ready" : "Export"} description={project.topic} />

      {/* Progress: Review → Plan → Pay → Download */}
      <div className="mb-8 flex items-center">
        {["Review", "Choose plan", "Pay", "Download"].map((label, i, arr) => {
          const current = paid ? 3 : paying ? 2 : 1;
          const done = i < current;
          const active = i === current;
          return (
            <div key={label} className="flex flex-1 items-center last:flex-none">
              <div className="flex items-center gap-2">
                <motion.span
                  animate={{ scale: active ? 1.1 : 1 }}
                  className={cn(
                    "grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 text-xs font-semibold transition-colors",
                    done && "border-success bg-success text-white",
                    active && "border-violet bg-violet text-white shadow-glow",
                    !done && !active && "border-line bg-elevated text-muted"
                  )}
                >
                  {done ? <Check className="h-4 w-4" /> : i + 1}
                </motion.span>
                <span className={cn("hidden text-sm sm:inline", active ? "font-medium text-fg" : "text-muted")}>{label}</span>
              </div>
              {i < arr.length - 1 && (
                <div className="mx-3 h-0.5 flex-1 overflow-hidden rounded-full bg-line">
                  <motion.div className="h-full bg-success" initial={false} animate={{ width: done ? "100%" : "0%" }} transition={{ duration: 0.5 }} />
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
        {/* Preview */}
        <div className="space-y-4">
          <Card className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-medium">Included in this export</h2>
              <Badge tone="violet">{assets} assets</Badge>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {[project.thumbnail, ...project.variations].filter(Boolean).map((src, i) => (
                <div key={i} className="relative aspect-video overflow-hidden rounded-xl border border-line">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" className="h-full w-full object-cover" />
                  {!paid && <span className="absolute inset-0 grid place-items-center font-display text-sm font-semibold text-white/70 [text-shadow:0_1px_6px_rgba(0,0,0,.35)] -rotate-12">TrendForgely</span>}
                </div>
              ))}
            </div>
            <div className="mt-4 space-y-2">
              {texts.map((t) => (
                <div key={t.platform} className="flex items-start gap-3 rounded-xl border border-line bg-bg/40 p-3">
                  <FileText className="mt-0.5 h-4 w-4 shrink-0 text-cyan" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium">{t.label}</p>
                    <p className={cn("line-clamp-2 text-xs text-muted", !paid && "select-none blur-[2px]")}>{t.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {paid && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <Card className="border-success/30 p-5">
                <div className="mb-4 flex items-center gap-2 font-medium"><PartyPopper className="h-5 w-5 text-success" /> Download your clean, watermark-free files</div>
                <div className="grid gap-2 sm:grid-cols-3">
                  <Button variant="secondary" onClick={() => downloadBlob(textsAsFile(project), `${slug(project.topic)}-copy.md`)} disabled={!texts.length}>
                    <FileText /> All copy
                  </Button>
                  <Button variant="secondary" onClick={() => {
                    const name = slug(project.topic);
                    if (project.thumbnail) downloadUrl(project.thumbnail, `${name}-thumbnail.${extFromDataUrl(project.thumbnail)}`);
                    project.variations.forEach((v, i) => downloadUrl(v, `${name}-art-${i + 1}.${extFromDataUrl(v)}`));
                  }} disabled={!project.thumbnail && !project.variations.length}>
                    <ImageIcon /> Images
                  </Button>
                  <Button variant="secondary" onClick={downloadVideo} loading={rendering > 0}>
                    {rendering > 0 ? `Rendering ${Math.round(rendering * 100)}%` : <><Clapperboard /> HD video</>}
                  </Button>
                </div>
                <Button className="mt-3 w-full" onClick={downloadAll}><Download /> Download everything</Button>
              </Card>
            </motion.div>
          )}
        </div>

        {/* Plans */}
        {!paid && (
          <Card className="h-fit p-5 lg:sticky lg:top-10">
            <h2 className="mb-1 font-display text-xl font-semibold">Unlock your files</h2>
            <p className="mb-5 text-sm text-muted">Remove watermarks and download everything in HD.</p>
            {configured && user && (credits ?? 0) > 0 && (
              <div className="mb-5 rounded-2xl border border-violet bg-violet-soft p-4">
                <p className="text-sm font-medium">You have {credits} export credit{credits === 1 ? "" : "s"}</p>
                <p className="mt-0.5 text-xs text-muted">Use one to unlock this project now. No payment needed.</p>
                <Button className="mt-3 w-full" onClick={useCredit} loading={unlocking}>Use 1 credit</Button>
              </div>
            )}
            {configured && !user && (
              <p className="mb-4 rounded-xl bg-surface px-3 py-2 text-xs text-muted">You&apos;ll sign in first so your purchase is saved to your account.</p>
            )}
            <div className="space-y-2">
              {PLANS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPlan(p.id)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl border p-4 text-left transition",
                    plan === p.id ? "border-violet/60 bg-violet-soft" : "border-line hover:border-fg/20"
                  )}
                >
                  <span className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-full border", plan === p.id ? "border-violet bg-violet" : "border-line")}>
                    {plan === p.id && <Check className="h-3 w-3 text-white" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 text-sm font-medium">{p.name} {p.popular && <Badge>Popular</Badge>}</span>
                    <span className="block text-xs text-muted">{p.tagline}</span>
                  </span>
                  <span className="font-display font-semibold">${p.price}<span className="text-xs font-normal text-muted">{p.interval ? "/mo" : ""}</span></span>
                </button>
              ))}
            </div>
            <Button size="lg" className="mt-5 w-full" onClick={pay} loading={paying}>
              <Lock /> Pay with Stripe
            </Button>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted"><ShieldCheck className="h-3.5 w-3.5" /> Secure payment by Stripe</p>
          </Card>
        )}
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense>
      <Checkout />
    </Suspense>
  );
}
