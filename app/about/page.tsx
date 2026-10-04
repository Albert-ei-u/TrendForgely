import Link from "next/link";
import { ArrowRight, Video, PenLine, Share2, Mic, Radar, Sparkles } from "lucide-react";
import { Logo } from "@/components/logo";
import { buttonVariants } from "@/components/ui/button";
import { Card, Glow } from "@/components/ui/misc";

export const metadata = { title: "About — TrendForgely" };

const AUDIENCE = [
  { icon: Video, title: "Video creators", text: "Hook viewers in the first 3 seconds with trend-aware scripts." },
  { icon: PenLine, title: "Writers", text: "Find the angle on a story before it goes mainstream." },
  { icon: Share2, title: "Social managers", text: "Keep every channel fresh without starting from a blank page." },
  { icon: Mic, title: "Podcasters", text: "Know what your listeners care about this week." },
];

export default function AboutPage() {
  return (
    <div className="relative overflow-x-hidden">
      <header className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5">
        <Logo />
        <Link href="/dashboard" className={buttonVariants({ size: "sm" })}>Open app <ArrowRight /></Link>
      </header>

      <section className="relative px-5 py-24 text-center">
        <Glow className="left-1/2 top-0 -z-10 h-[400px] w-[600px] -translate-x-1/2 bg-violet/20" />
        <h1 className="mx-auto max-w-3xl font-display text-5xl font-semibold tracking-tight md:text-6xl">
          Built for creators who move <span className="text-gradient">before the wave</span>.
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-muted">
          TrendForgely watches the news and social conversation around the clock, then hands you everything you need to
          publish about it — copy for every platform, visuals and a short video — while the topic is still rising.
        </p>
      </section>

      <section className="mx-auto grid max-w-5xl gap-4 px-5 md:grid-cols-2">
        <Card className="p-8">
          <Radar className="mb-6 h-7 w-7 text-cyan" />
          <h2 className="font-display text-2xl font-semibold">Signal, not noise</h2>
          <p className="mt-2 text-muted">We pull global and local headlines every hour, summarize why each one matters and score how likely it is to take off.</p>
        </Card>
        <Card className="p-8">
          <Sparkles className="mb-6 h-7 w-7 text-violet" />
          <h2 className="font-display text-2xl font-semibold">From idea to post</h2>
          <p className="mt-2 text-muted">Pick a tone and platforms; TrendForgely writes, illustrates and edits. You stay the creative director.</p>
        </Card>
      </section>

      <section className="mx-auto max-w-5xl px-5 py-24">
        <h2 className="mb-8 font-display text-3xl font-semibold tracking-tight">Who it&apos;s for</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {AUDIENCE.map((a) => (
            <Card key={a.title} className="p-6">
              <a.icon className="mb-4 h-5 w-5 text-violet" />
              <h3 className="font-medium">{a.title}</h3>
              <p className="mt-1 text-sm text-muted">{a.text}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="px-5 pb-24 text-center">
        <Link href="/dashboard" className={buttonVariants({ size: "lg" })}>Start forging <ArrowRight /></Link>
      </section>
    </div>
  );
}
