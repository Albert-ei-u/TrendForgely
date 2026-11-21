"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Search, Plus, Minus, Loader2, Shield, Sparkles, Coins } from "lucide-react";
import { LocalTime } from "@/components/local-time";
import { cn } from "@/lib/utils";
import type { AppRole } from "@/types/database";

export type AdminUserRow = {
  id: string;
  email: string;
  full_name: string | null;
  role: AppRole;
  subscription_tier: "free" | "pro" | "studio";
  credits: number;
  created_at: string;
};

const ROLES: AppRole[] = ["user", "admin", "super_admin"];
const PLANS: ("free" | "pro" | "studio")[] = ["free", "pro", "studio"];

export function AdminUsersTable({
  initialUsers,
  currentUserId,
  isSuperAdmin,
}: {
  initialUsers: AdminUserRow[];
  currentUserId: string;
  isSuperAdmin: boolean;
}) {
  const router = useRouter();
  const [users, setUsers] = useState<AdminUserRow[]>(initialUsers);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [planFilter, setPlanFilter] = useState<string>("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (planFilter !== "all" && u.subscription_tier !== planFilter) return false;
      if (!q) return true;
      return (
        u.email.toLowerCase().includes(q) ||
        (u.full_name?.toLowerCase().includes(q) ?? false) ||
        u.id.toLowerCase().includes(q)
      );
    });
  }, [users, search, roleFilter, planFilter]);

  const updateUser = async (
    userId: string,
    payload: { role?: AppRole; plan?: "free" | "pro" | "studio"; creditsDelta?: number; creditsBalance?: number }
  ) => {
    setBusyId(userId);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, ...payload }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update account.");

      setUsers((prev) =>
        prev.map((u) =>
          u.id === userId
            ? {
                ...u,
                role: data.user.role ?? u.role,
                subscription_tier: data.user.subscription_tier ?? u.subscription_tier,
                credits: typeof data.user.credits === "number" ? data.user.credits : u.credits,
              }
            : u
        )
      );
      toast.success("Account updated");
      router.refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div className="flex h-9 items-center gap-2 rounded-xl border border-line bg-surface px-3 focus-within:border-violet">
          <Search className="h-4 w-4 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search email or name…"
            className="w-48 bg-transparent text-xs outline-none placeholder:text-muted sm:w-64"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            aria-label="Filter by role"
            className="h-9 rounded-xl border border-line bg-surface px-3 text-xs outline-none focus:border-violet"
          >
            <option value="all">All roles</option>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                Role: {r}
              </option>
            ))}
          </select>
          <select
            value={planFilter}
            onChange={(e) => setPlanFilter(e.target.value)}
            aria-label="Filter by plan"
            className="h-9 rounded-xl border border-line bg-surface px-3 text-xs outline-none focus:border-violet"
          >
            <option value="all">All plans</option>
            {PLANS.map((p) => (
              <option key={p} value={p}>
                Plan: {p}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-xs text-muted">
            <tr>
              <th className="px-5 py-3 font-medium">Account</th>
              <th className="px-5 py-3 font-medium">
                <span className="inline-flex items-center gap-1">
                  <Shield className="h-3.5 w-3.5" /> Role
                </span>
              </th>
              <th className="px-5 py-3 font-medium">
                <span className="inline-flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5" /> Plan
                </span>
              </th>
              <th className="px-5 py-3 font-medium">
                <span className="inline-flex items-center gap-1">
                  <Coins className="h-3.5 w-3.5" /> Export Credits
                </span>
              </th>
              <th className="px-5 py-3 font-medium">Created</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {filtered.map((user) => {
              const isBusy = busyId === user.id;
              const isSelf = user.id === currentUserId;
              return (
                <tr key={user.id} className="transition hover:bg-surface/50">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <div>
                        <p className="font-medium leading-tight">
                          {user.email}
                          {isSelf && (
                            <span className="ml-2 rounded-full bg-surface px-2 py-0.5 text-[10px] font-normal text-muted">
                              You
                            </span>
                          )}
                        </p>
                        {user.full_name && <p className="text-xs text-muted">{user.full_name}</p>}
                      </div>
                      {isBusy && <Loader2 className="h-3.5 w-3.5 animate-spin text-violet" />}
                    </div>
                  </td>

                  {/* Role selector (Super Admin only) */}
                  <td className="px-5 py-3">
                    {isSuperAdmin ? (
                      <select
                        value={user.role}
                        disabled={isBusy || isSelf}
                        onChange={(e) => updateUser(user.id, { role: e.target.value as AppRole })}
                        aria-label={`Role for ${user.email}`}
                        className={cn(
                          "rounded-lg border border-line bg-surface px-2.5 py-1 text-xs font-medium outline-none transition focus:border-violet disabled:opacity-60",
                          user.role === "super_admin"
                            ? "border-pink/40 bg-pink-soft text-pink"
                            : user.role === "admin"
                              ? "border-violet/40 bg-violet-soft text-violet"
                              : "text-fg"
                        )}
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-1 text-xs font-medium",
                          user.role === "super_admin"
                            ? "bg-pink-soft text-pink"
                            : user.role === "admin"
                              ? "bg-violet-soft text-violet"
                              : "bg-surface text-muted"
                        )}
                      >
                        {user.role}
                      </span>
                    )}
                  </td>

                  {/* Plan selector (Admin + Super Admin) */}
                  <td className="px-5 py-3">
                    <select
                      value={user.subscription_tier}
                      disabled={isBusy}
                      onChange={(e) => updateUser(user.id, { plan: e.target.value as "free" | "pro" | "studio" })}
                      aria-label={`Plan for ${user.email}`}
                      className={cn(
                        "rounded-lg border border-line bg-surface px-2.5 py-1 text-xs font-medium capitalize outline-none transition focus:border-violet disabled:opacity-60",
                        user.subscription_tier !== "free" ? "border-cyan/40 bg-cyan-soft text-fg" : "text-muted"
                      )}
                    >
                      {PLANS.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </td>

                  {/* Credits controls */}
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-1.5">
                      <span className="min-w-[28px] font-display text-sm font-semibold tabular-nums">
                        {user.credits}
                      </span>
                      <button
                        type="button"
                        disabled={isBusy || user.credits <= 0}
                        onClick={() => updateUser(user.id, { creditsDelta: -1 })}
                        title="Remove 1 credit"
                        className="grid h-6 w-6 place-items-center rounded-md border border-line bg-surface text-muted transition hover:border-fg/30 hover:text-fg disabled:opacity-40"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => updateUser(user.id, { creditsDelta: 1 })}
                        title="Add 1 credit"
                        className="grid h-6 w-6 place-items-center rounded-md border border-line bg-surface text-muted transition hover:border-violet hover:text-violet disabled:opacity-40"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => updateUser(user.id, { creditsDelta: 5 })}
                        title="Add 5 credits (Creator Pack)"
                        className="rounded-md border border-line bg-surface px-1.5 py-0.5 text-[11px] font-medium text-violet transition hover:border-violet hover:bg-violet-soft disabled:opacity-40"
                      >
                        +5
                      </button>
                    </div>
                  </td>

                  <td className="whitespace-nowrap px-5 py-3 text-muted">
                    <LocalTime value={user.created_at} dateOnly />
                  </td>
                </tr>
              );
            })}
            {!filtered.length && (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-sm text-muted">
                  No accounts match your filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
