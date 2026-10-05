import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/logo";
import { site } from "@/lib/site";

export type LegalSection = { id: string; title: string; body: React.ReactNode };

export function LegalPage({ title, intro, sections }: { title: string; intro: string; sections: LegalSection[] }) {
  return (
    <div className="min-h-screen">
      <header className="border-b border-line">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5">
          <Logo />
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
            <ArrowLeft className="h-4 w-4" /> Back home
          </Link>
        </div>
      </header>

      <div className="mx-auto grid max-w-5xl gap-12 px-5 py-14 lg:grid-cols-[200px_minmax(0,1fr)]">
        {/* Table of contents */}
        <nav className="hidden lg:block">
          <div className="sticky top-10 space-y-1 text-sm">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">On this page</p>
            {sections.map((s) => (
              <a key={s.id} href={`#${s.id}`} className="block rounded-lg px-2 py-1 text-muted transition hover:bg-fg/[0.04] hover:text-fg">
                {s.title}
              </a>
            ))}
          </div>
        </nav>

        <article>
          <p className="text-xs font-medium text-muted">Last updated {site.lastUpdated}</p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-4 text-lg text-muted">{intro}</p>

          <div className="mt-10 space-y-10">
            {sections.map((s, i) => (
              <section key={s.id} id={s.id} className="scroll-mt-10">
                <h2 className="flex items-baseline gap-3 font-display text-xl font-semibold">
                  <span className="text-sm text-violet">{String(i + 1).padStart(2, "0")}</span>
                  {s.title}
                </h2>
                <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-fg/80 [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1.5">{s.body}</div>
              </section>
            ))}
          </div>

          <div className="mt-14 rounded-2xl border border-line bg-surface p-5 text-sm">
            Questions? Email us at{" "}
            <a href={`mailto:${site.contactEmail}`} className="font-medium text-violet hover:underline">
              {site.contactEmail}
            </a>
            .
          </div>
        </article>
      </div>
    </div>
  );
}
