"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Users, Sparkles, Flame, GraduationCap, Laugh, Rocket, Heart, Briefcase, ArrowRight } from "lucide-react";
import { Badge, Card, PageHeader } from "@/components/ui/misc";
import { cn } from "@/lib/utils";

// Starter templates the community uses most. Each opens the Studio pre-filled.
const TEMPLATES = [
  { cat: "Explainers", icon: GraduationCap, title: "Explain it like I'm 5", topic: "Why everyone is talking about AI agents", note: "Break the topic into 3 simple analogies a kid would understand." },
  { cat: "Explainers", icon: GraduationCap, title: "Myth vs. fact", topic: "The truth about intermittent fasting", note: "Structure as 3 myths, each followed by the real fact." },
  { cat: "Hot takes", icon: Flame, title: "Unpopular opinion", topic: "Remote work is overrated", note: "Open with a bold unpopular opinion, back it with 2 arguments, invite debate." },
  { cat: "Hot takes", icon: Flame, title: "What nobody tells you", topic: "Starting a business in your 20s", note: "Reveal 3 things insiders know but rarely say." },
  { cat: "Funny", icon: Laugh, title: "Expectation vs. reality", topic: "Working from home", note: "Contrast expectation vs reality in short punchy beats." },
  { cat: "Funny", icon: Laugh, title: "POV skit", topic: "POV: you just discovered a new viral trend", note: "Write as a short POV skit with on-screen text cues." },
  { cat: "Growth", icon: Rocket, title: "Listicle that hooks", topic: "5 free tools every creator needs", note: "Number each item, one line on why it matters, end with a save-this CTA." },
  { cat: "Growth", icon: Rocket, title: "Before → after", topic: "Redesigning my morning routine", note: "Tell it as a transformation: before, turning point, after." },
  { cat: "Story", icon: Heart, title: "Personal story", topic: "The day I almost quit", note: "Use storytelling: setup, conflict, lesson. Keep it honest and warm." },
  { cat: "Business", icon: Briefcase, title: "Industry breakdown", topic: "How streaming companies actually make money", note: "Explain the business model with one surprising number." },
];

const CATS = ["All", ...Array.from(new Set(TEMPLATES.map((t) => t.cat)))];

export default function CommunityPage() {
  const [cat, setCat] = useState("All");
  const shown = TEMPLATES.filter((t) => cat === "All" || t.cat === cat);

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Community" description="Proven content formats from creators. Pick one, make it yours." />

      <Card className="relative mb-8 overflow-hidden p-6">
        
        <div className="relative flex items-center gap-4">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-violet"><Users className="h-6 w-6 text-white" /></div>
          <div>
            <p className="font-medium">Formats that perform</p>
            <p className="text-sm text-muted">Each template pre-fills the Studio with a topic and instructions. Swap in any trend.</p>
          </div>
        </div>
      </Card>

      <div className="mb-6 flex flex-wrap gap-2">
        {CATS.map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            className={cn("rounded-full border px-4 py-1.5 text-sm transition", cat === c ? "border-violet/60 bg-violet-soft text-fg" : "border-line text-muted hover:text-fg")}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((t, i) => (
          <motion.div key={t.title} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
            <Link href={`/studio?topic=${encodeURIComponent(t.topic)}&note=${encodeURIComponent(t.note)}`}>
              <Card className="group flex h-full flex-col p-5 transition hover:-translate-y-1 hover:border-violet hover:shadow-lift">
                <div className="mb-4 flex items-center justify-between">
                  <t.icon className="h-5 w-5 text-violet" />
                  <Badge tone="neutral">{t.cat}</Badge>
                </div>
                <h3 className="font-display text-lg font-semibold">{t.title}</h3>
                <p className="mt-1 text-sm text-muted">{t.note}</p>
                <div className="mt-auto flex items-center justify-between pt-5 text-xs">
                  <span className="truncate text-muted">e.g. “{t.topic}”</span>
                  <span className="flex shrink-0 items-center gap-1 font-medium text-violet group-hover:text-fg">
                    <Sparkles className="h-3.5 w-3.5" /> Use <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </Card>
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
