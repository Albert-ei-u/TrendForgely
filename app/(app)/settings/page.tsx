"use client";

import Link from "next/link";
import { ArrowLeft, CreditCard, LogOut, Mail, Settings, ShieldCheck, Sparkles } from "lucide-react";
import { useAuth } from "@/components/auth-provider";

const labelForPlan = (plan: string) => plan === "free" ? "Free" : `${plan[0].toUpperCase()}${plan.slice(1)}`;

export default function SettingsPage() {
  const { user, plan, credits, role, signOut } = useAuth();
  const name = (user?.user_metadata?.full_name as string | undefined) || user?.email || "Your account";
  const avatar = user?.user_metadata?.avatar_url as string | undefined;

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/dashboard" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg"><ArrowLeft className="h-4 w-4" /> Back to dashboard</Link>
      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <p className="mb-1 flex items-center gap-1.5 text-xs font-medium text-violet"><Settings className="h-3.5 w-3.5" /> Account</p>
          <h1 className="font-display text-3xl font-semibold tracking-tight">Account settings</h1>
          <p className="mt-1 text-sm text-muted">Manage your profile, plan, and account access.</p>
        </div>
        <button onClick={signOut} className="inline-flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm text-muted hover:border-danger hover:text-danger"><LogOut className="h-4 w-4" /> Sign out</button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-2xl border border-line bg-elevated p-5">
          <p className="text-xs font-medium text-muted">Profile</p>
          <div className="mt-4 flex items-center gap-3">
            {avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatar} alt="" className="h-12 w-12 rounded-full object-cover" />
            ) : (
              <span className="grid h-12 w-12 place-items-center rounded-full bg-violet text-lg font-semibold text-white">{name[0]?.toUpperCase()}</span>
            )}
            <div className="min-w-0"><p className="truncate font-medium">{name}</p><p className="mt-0.5 flex items-center gap-1 text-sm text-muted"><Mail className="h-3.5 w-3.5" /> {user?.email}</p><span className="mt-1 inline-flex rounded-full bg-violet-soft px-2 py-0.5 text-[10px] font-medium text-violet">{role === "super_admin" ? "Super administrator" : role === "admin" ? "Administrator" : "User"}</span></div>
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-elevated p-5">
          <p className="text-xs font-medium text-muted">Current plan</p>
          <div className="mt-4 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-soft text-violet"><Sparkles className="h-5 w-5" /></span><div><p className="font-display text-xl font-semibold">{labelForPlan(plan)} plan</p><p className="text-sm text-muted">{credits ?? 0} export credit{credits === 1 ? "" : "s"} available</p></div></div>
          {plan === "free" && <Link href="/checkout" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-violet px-4 py-2 text-sm font-medium text-white hover:bg-cyan"><CreditCard className="h-4 w-4" /> Explore plans</Link>}
        </section>
      </div>

      <section className="mt-4 rounded-2xl border border-line bg-elevated p-5">
        <p className="flex items-center gap-2 font-medium"><ShieldCheck className="h-4 w-4 text-violet" /> Security</p>
        <p className="mt-2 text-sm text-muted">Your account is managed securely by Supabase Auth. Use the sign-out button whenever you are on a shared device.</p>
      </section>
    </div>
  );
}
