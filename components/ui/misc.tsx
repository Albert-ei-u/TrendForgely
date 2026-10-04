import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("glass rounded-2xl", className)} {...props} />;
}

export function Badge({ className, tone = "violet", ...props }: React.HTMLAttributes<HTMLSpanElement> & { tone?: "violet" | "cyan" | "neutral" | "success" }) {
  const tones = {
    violet: "bg-violet-soft text-violet border-violet/20",
    cyan: "bg-cyan-soft text-cyan border-cyan/20",
    neutral: "bg-fg/[0.04] text-muted border-line",
    success: "bg-success/10 text-success border-success/20",
  };
  return <span className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium", tones[tone], className)} {...props} />;
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div className={cn("relative overflow-hidden rounded-2xl bg-fg/[0.03]", className)}>
      <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-fg/[0.04] to-transparent" />
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  className,
}: {
  value: T;
  options: { id: T; label: React.ReactNode }[];
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div className={cn("flex rounded-xl border border-line bg-surface p-1 text-xs", className)}>
      {options.map((o) => (
        <button
          key={o.id}
          onClick={() => onChange(o.id)}
          className={cn(
            "flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 font-medium transition",
            value === o.id ? "bg-elevated text-fg shadow-sm ring-1 ring-line" : "text-muted hover:text-fg"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function PageHeader({ title, description, children }: { title: string; description?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {children}
    </div>
  );
}

// Decorative blurred glows were removed with the light theme (no gradients).
export function Glow(_: { className?: string }) {
  return null;
}

// Counts up to a number when it changes (used for the viral score).
export function CountUp({ value, suffix = "" }: { value: number; suffix?: string }) {
  const [n, setN] = React.useState(0);
  React.useEffect(() => {
    let raf = 0;
    let start: number | null = null; // use the frame clock only (mixing clocks stalled at 0)
    const tick = (t: number) => {
      start ??= t;
      const p = Math.min(1, Math.max(0, (t - start) / 900));
      setN(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    // Fallback: if frames are throttled (background tab, etc.), still land on the real value.
    const done = setTimeout(() => setN(value), 1000);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(done);
    };
  }, [value]);
  return <>{n}{suffix}</>;
}
