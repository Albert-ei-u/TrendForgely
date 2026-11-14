"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Search, Menu, X, Info, House, CornerDownLeft, Pin, PinOff, Command, LogIn, LogOut, Loader2, Settings, ShieldCheck } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { LogoMark, Wordmark } from "@/components/logo";
import { ForgeIcon, LaunchIcon, NewForgeIcon, OrbitIcon, RadarIcon, ScopeIcon, StackIcon } from "@/components/icons";
import { cn } from "@/lib/utils";

type NavIcon = (p: { active?: boolean; className?: string }) => React.ReactNode;

export const NAV: { href: string; label: string; hint: string; key: string; icon: NavIcon }[] = [
  { href: "/dashboard", label: "Trends", hint: "Live radar", key: "T", icon: RadarIcon },
  { href: "/niche", label: "Niche Intel", hint: "Study a field", key: "N", icon: ScopeIcon },
  { href: "/studio", label: "Studio", hint: "Forge content", key: "S", icon: ForgeIcon },
  { href: "/library", label: "Library", hint: "Saved projects", key: "L", icon: StackIcon },
  { href: "/community", label: "Community", hint: "Formats", key: "C", icon: OrbitIcon },
  { href: "/checkout", label: "Export", hint: "Download files", key: "E", icon: LaunchIcon },
];

const ADMIN_NAV = { href: "/admin", label: "Admin", hint: "Manage TrendForgely", key: "A", icon: ShieldCheck as NavIcon };

function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");

  useEffect(() => {
    if (!open) setQ("");
  }, [open]);

  const items = [
    ...NAV.map((n) => ({ label: `Go to ${n.label}`, icon: n.icon, run: () => router.push(n.href) })),
    { label: "Home", icon: (() => <House className="h-5 w-5" />) as NavIcon, run: () => router.push("/") },
    { label: "About TrendForgely", icon: (() => <Info className="h-5 w-5" />) as NavIcon, run: () => router.push("/about") },
  ].filter((i) => i.label.toLowerCase().includes(q.toLowerCase()));

  const go = (fn: () => void) => {
    fn();
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] grid place-items-start justify-center bg-fg/20 px-4 pt-[15vh] backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            initial={{ y: -10, scale: 0.98 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: -10, scale: 0.98 }}
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-line bg-elevated shadow-lift"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-line px-4">
              <Search className="h-4 w-4 text-muted" />
              <input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  if (q.trim()) go(() => router.push(`/dashboard?q=${encodeURIComponent(q.trim())}`));
                  else if (items[0]) go(items[0].run);
                }}
                placeholder="Search trends or jump to…"
                className="h-14 flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
              />
              <kbd className="rounded border border-line px-1.5 text-[10px] text-muted">ESC</kbd>
            </div>
            <div className="max-h-80 overflow-y-auto p-2">
              {q.trim() && (
                <button
                  onClick={() => go(() => router.push(`/dashboard?q=${encodeURIComponent(q.trim())}`))}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-fg/[0.04]"
                >
                  <RadarIcon className="text-violet" /> Search trends for “{q}”
                  <CornerDownLeft className="ml-auto h-3.5 w-3.5 text-muted" />
                </button>
              )}
              {items.map((i) => (
                <button
                  key={i.label}
                  onClick={() => go(i.run)}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-muted hover:bg-fg/[0.04] hover:text-fg"
                >
                  <i.icon /> {i.label}
                </button>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function NavItem({ item, active, expanded }: { item: (typeof NAV)[number]; active: boolean; expanded: boolean }) {
  return (
    <Link
      href={item.href}
      className={cn(
        "group relative flex h-11 items-center rounded-xl transition-colors",
        active ? "text-white" : "text-muted hover:text-fg"
      )}
    >
      {active && (
        <motion.span
          layoutId="nav-pill"
          className="absolute inset-0 rounded-xl bg-violet shadow-glow"
          transition={{ type: "spring", stiffness: 420, damping: 34 }}
        />
      )}
      {!active && <span className="absolute inset-0 rounded-xl bg-fg/[0.04] opacity-0 transition group-hover:opacity-100" />}
      <span className="relative grid w-11 shrink-0 place-items-center transition-transform group-hover:scale-110">
        <item.icon active={active} />
      </span>
      <AnimatePresence>
        {expanded && (
          <motion.span
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -6 }}
            className="relative flex min-w-0 flex-1 items-center justify-between pr-3"
          >
            <span className="leading-tight">
              <span className="block text-sm font-medium">{item.label}</span>
              <span className={cn("block text-[11px]", active ? "text-white/70" : "text-muted")}>{item.hint}</span>
            </span>
            <kbd className={cn("rounded px-1.5 text-[10px]", active ? "bg-white/20 text-white" : "border border-line text-muted")}>{item.key}</kbd>
          </motion.span>
        )}
      </AnimatePresence>
      {/* Tooltip when collapsed */}
      {!expanded && (
        <span className="pointer-events-none absolute left-full z-50 ml-3 whitespace-nowrap rounded-lg bg-fg px-2.5 py-1 text-xs text-bg opacity-0 shadow-lift transition group-hover:opacity-100">
          {item.label}
        </span>
      )}
    </Link>
  );
}

function AccountBlock({ expanded }: { expanded: boolean }) {
  const { configured, user, credits, plan, signOut } = useAuth();
  const pathname = usePathname();

  if (!configured || !user) {
    return (
      <Link
        href={configured ? `/login?next=${encodeURIComponent(pathname)}` : "/checkout"}
        className="group relative mt-2 flex h-11 items-center rounded-xl border border-line transition hover:border-violet"
      >
        <span className="grid w-11 shrink-0 place-items-center text-muted group-hover:text-violet"><LogIn className="h-[18px] w-[18px]" /></span>
        {expanded ? (
          <span className="text-xs leading-tight">
            <span className="block font-medium">{configured ? "Sign in" : "Free plan"}</span>
            <span className="text-muted">{configured ? "Sync & export" : "Previews are watermarked"}</span>
          </span>
        ) : (
          <span className="pointer-events-none absolute left-full z-50 ml-3 whitespace-nowrap rounded-lg bg-fg px-2.5 py-1 text-xs text-bg opacity-0 shadow-lift transition group-hover:opacity-100">
            {configured ? "Sign in" : "Free plan"}
          </span>
        )}
      </Link>
    );
  }

  const name = (user.user_metadata?.full_name as string | undefined) || user.email || "You";
  const avatar = user.user_metadata?.avatar_url as string | undefined;
  return (
    <div className="group relative mt-2 flex h-12 items-center rounded-xl border border-line">
      <Link href="/settings" className="flex min-w-0 flex-1 items-center" title="Account settings">
        <span className="grid w-11 shrink-0 place-items-center">
          {avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatar} alt="" className="h-8 w-8 rounded-full object-cover" />
          ) : (
            <span className="grid h-8 w-8 place-items-center rounded-full bg-violet text-xs font-semibold text-white">{name[0]?.toUpperCase()}</span>
          )}
        </span>
        {expanded && (
          <span className="min-w-0 flex-1 text-xs leading-tight">
            <span className="block truncate font-medium">{name}</span>
            <span className="text-muted">{plan === "free" ? "Free plan" : `${plan[0].toUpperCase()}${plan.slice(1)} plan`} · {credits ?? 0} credit{credits === 1 ? "" : "s"}</span>
          </span>
        )}
        {!expanded && <span className="pointer-events-none absolute left-full z-50 ml-3 whitespace-nowrap rounded-lg bg-fg px-2.5 py-1 text-xs text-bg opacity-0 shadow-lift transition group-hover:opacity-100">Account settings</span>}
      </Link>
      {expanded && (
        <button onClick={signOut} className="mr-1.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted hover:bg-fg/[0.05] hover:text-danger" aria-label="Sign out" title="Sign out">
          <LogOut className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { configured, user, loading, role } = useAuth();
  const [palette, setPalette] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [hover, setHover] = useState(false);
  const expanded = pinned || hover;

  useEffect(() => {
    if (!loading && configured && !user) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [configured, loading, pathname, router, user]);

  useEffect(() => {
    try {
      setPinned(localStorage.getItem("tf-sidebar-pinned") === "1");
    } catch {}
  }, []);

  useEffect(() => setMobile(false), [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((p) => !p);
        return;
      }
      if (e.key === "Escape") setPalette(false);
      const el = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || el.closest("input, textarea, select, [contenteditable]")) return;
      const hit = [...NAV, ...(role === "admin" ? [ADMIN_NAV] : [])].find((n) => n.key === e.key.toUpperCase());
      if (hit) router.push(hit.href);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [role, router]);

  if (loading || (configured && !user)) {
    return (
      <div className="grid min-h-screen place-items-center bg-bg px-6">
        <div className="flex items-center gap-2 text-sm text-muted"><Loader2 className="h-4 w-4 animate-spin text-violet" /> Checking your account…</div>
      </div>
    );
  }

  if (!configured) {
    return (
      <div className="grid min-h-screen place-items-center bg-bg px-6">
        <div className="max-w-sm rounded-2xl border border-line bg-elevated p-6 text-center">
          <p className="font-display text-xl font-semibold">Sign-in is required</p>
          <p className="mt-2 text-sm text-muted">Connect Supabase in <code className="rounded bg-surface px-1">.env.local</code> before using the app.</p>
          <Link href="/login" className="mt-5 inline-flex h-10 items-center rounded-xl bg-violet px-4 text-sm font-medium text-white">Open sign in</Link>
        </div>
      </div>
    );
  }

  const togglePin = () => {
    setPinned((p) => {
      try {
        localStorage.setItem("tf-sidebar-pinned", p ? "0" : "1");
      } catch {}
      return !p;
    });
  };

  // ⌘K palette + single-letter shortcuts (T, S, L, C, E) when not typing.
  return (
    <div className="flex min-h-screen">
      {/* Desktop rail */}
      <motion.aside
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        animate={{ width: expanded ? 248 : 76 }}
        transition={{ type: "spring", stiffness: 380, damping: 36 }}
        className="fixed inset-y-3 left-3 z-40 hidden flex-col overflow-visible rounded-3xl border border-line bg-elevated/95 p-2.5 shadow-lift backdrop-blur lg:flex"
      >
        {/* Brand */}
        <div className="mb-4 flex h-12 items-center gap-2.5 px-1.5">
          <Link href="/" aria-label="Home"><LogoMark /></Link>
          <AnimatePresence>
            {expanded && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-1 items-center justify-between">
                <Wordmark />
                <button onClick={togglePin} className="rounded-lg p-1.5 text-muted hover:bg-fg/[0.05] hover:text-fg" aria-label={pinned ? "Unpin sidebar" : "Pin sidebar"}>
                  {pinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* New forge */}
        <Link
          href="/studio?new=1"
          className="group relative mb-2 flex h-11 items-center overflow-hidden rounded-xl bg-fg text-bg transition hover:bg-fg/90"
        >
          <span className="grid w-11 shrink-0 place-items-center transition-transform duration-300 group-hover:rotate-90">
            <NewForgeIcon />
          </span>
          {expanded && <span className="whitespace-nowrap text-sm font-medium">New forge</span>}
        </Link>

        <button
          onClick={() => setPalette(true)}
          className="group relative mb-4 flex h-11 items-center rounded-xl text-muted transition hover:bg-fg/[0.04] hover:text-fg"
        >
          <span className="grid w-11 shrink-0 place-items-center"><Search className="h-[18px] w-[18px]" /></span>
          {expanded ? (
            <span className="flex flex-1 items-center justify-between pr-3 text-sm">
              Search
              <span className="flex items-center gap-0.5 rounded border border-line px-1.5 text-[10px]"><Command className="h-2.5 w-2.5" />K</span>
            </span>
          ) : (
            <span className="pointer-events-none absolute left-full z-50 ml-3 whitespace-nowrap rounded-lg bg-fg px-2.5 py-1 text-xs text-bg opacity-0 shadow-lift transition group-hover:opacity-100">
              Search ⌘K
            </span>
          )}
        </button>

        <div className="mb-2 h-px bg-line" />

        <nav className="flex flex-col gap-1">
          {NAV.map((n) => (
            <NavItem key={n.href} item={n} active={pathname.startsWith(n.href)} expanded={expanded} />
          ))}
          {role === "admin" && <NavItem item={ADMIN_NAV} active={pathname.startsWith("/admin")} expanded={expanded} />}
        </nav>

        {/* Live status */}
        <div className="mt-auto">
          <div className="flex h-11 items-center rounded-xl bg-surface">
            <span className="relative grid w-11 shrink-0 place-items-center">
              <span className="absolute h-3 w-3 animate-ping rounded-full bg-success/40" />
              <span className="h-2 w-2 rounded-full bg-success" />
            </span>
            {expanded && (
              <span className="text-xs leading-tight">
                <span className="block font-medium">Radar live</span>
                <span className="text-muted">Refreshes hourly</span>
              </span>
            )}
          </div>
          <AccountBlock expanded={expanded} />
        </div>
      </motion.aside>

      {/* Mobile: top bar + bottom tab bar */}
      <div className="fixed inset-x-0 top-0 z-50 flex h-14 items-center justify-between border-b border-line bg-bg/85 px-4 backdrop-blur lg:hidden">
        <Link href="/" className="flex items-center gap-2"><LogoMark className="h-7 w-7" /><Wordmark /></Link>
        <div className="flex gap-1">
          <button onClick={() => setPalette(true)} className="p-2 text-muted" aria-label="Search"><Search className="h-5 w-5" /></button>
          <button onClick={() => setMobile((m) => !m)} className="p-2 text-muted" aria-label="Menu">
            {mobile ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      <nav className="fixed inset-x-3 bottom-3 z-50 flex justify-around rounded-2xl border border-line bg-elevated/95 p-1.5 shadow-lift backdrop-blur lg:hidden">
        {[...NAV, ...(role === "admin" ? [ADMIN_NAV] : [])].map((n) => {
          const active = pathname.startsWith(n.href);
          return (
            <Link key={n.href} href={n.href} className={cn("relative flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[10px]", active ? "text-white" : "text-muted")}>
              {active && <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-xl bg-violet" />}
              <span className="relative"><n.icon active={active} /></span>
              <span className="relative">{n.label}</span>
            </Link>
          );
        })}
      </nav>
      <AnimatePresence>
        {mobile && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="fixed inset-x-0 top-14 z-40 border-b border-line bg-elevated p-3 lg:hidden">
            <Link href="/studio?new=1" className="flex items-center gap-2 rounded-xl bg-fg px-4 py-3 text-sm font-medium text-bg"><NewForgeIcon /> New forge</Link>
            <Link href="/about" className="mt-1 flex items-center gap-2 rounded-xl px-4 py-3 text-sm text-muted"><Info className="h-4 w-4" /> About</Link>
          </motion.div>
        )}
      </AnimatePresence>

      <main
        className={cn(
          "relative min-w-0 flex-1 px-4 pb-28 pt-20 transition-[padding] duration-300 sm:px-8 lg:pb-16 lg:pt-10",
          pinned ? "lg:pl-[284px]" : "lg:pl-[112px]"
        )}
      >
        {children}
      </main>
      <CommandPalette open={palette} onClose={() => setPalette(false)} />
    </div>
  );
}
