import { redirect } from "next/navigation";
import { ShieldCheck, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getAppRole } from "@/lib/supabase/authorization";
import { AdminLiveRefresh } from "./live-refresh";
import { LocalTime } from "@/components/local-time";

export default async function AdminPage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login?next=/admin");

  const role = await getAppRole(auth.user.id);
  if (role === "user") redirect("/dashboard");
  const isSuperAdmin = role === "super_admin";

  const [{ data: users }, { data: events }, { count: activityCount }, { count: purchaseCount }] = await Promise.all([
    supabase.from("users").select("id, email, role, subscription_tier, created_at").order("created_at", { ascending: false }).limit(50),
    isSuperAdmin
      ? supabase.from("audit_logs").select("id, actor_id, action, entity_type, entity_id, metadata, created_at").order("created_at", { ascending: false }).limit(100)
      : Promise.resolve({ data: null }),
    isSuperAdmin ? supabase.from("audit_logs").select("id", { count: "exact", head: true }) : Promise.resolve({ count: null }),
    supabase.from("purchases").select("id", { count: "exact", head: true }),
  ]);

  const rows = users ?? [];
  const admins = rows.filter((user) => user.role === "admin").length;
  const superAdmins = rows.filter((user) => user.role === "super_admin").length;
  const emails = new Map(rows.map((user) => [user.id, user.email]));
  const activity = events ?? [];

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-8">
        <p className="mb-1 flex items-center gap-1.5 text-xs font-medium text-violet"><ShieldCheck className="h-3.5 w-3.5" /> Administration</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight">Admin dashboard</h1>
        <p className="mt-1 text-sm text-muted">Manage accounts and monitor the TrendForgely workspace. {isSuperAdmin && <AdminLiveRefresh />}</p>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <section className="rounded-2xl border border-line bg-elevated p-5"><p className="text-xs font-medium text-muted">Profiles</p><p className="mt-2 font-display text-3xl font-semibold">{rows.length}</p><p className="text-sm text-muted">Showing up to 50 accounts</p></section>
        <section className="rounded-2xl border border-line bg-elevated p-5"><p className="text-xs font-medium text-muted">Administrators</p><p className="mt-2 font-display text-3xl font-semibold">{admins + superAdmins}</p><p className="text-sm text-muted">{superAdmins} super admin</p></section>
        {isSuperAdmin && <section className="rounded-2xl border border-line bg-elevated p-5"><p className="text-xs font-medium text-muted">Tracked operations</p><p className="mt-2 font-display text-3xl font-semibold">{activityCount ?? 0}</p><p className="text-sm text-muted">Audit events recorded</p></section>}
        <section className="rounded-2xl border border-line bg-elevated p-5"><p className="text-xs font-medium text-muted">Purchases</p><p className="mt-2 font-display text-3xl font-semibold">{purchaseCount ?? 0}</p><p className="text-sm text-muted">Completed checkouts</p></section>
      </div>

      <section className="overflow-hidden rounded-2xl border border-line bg-elevated">
        <div className="flex items-center gap-2 border-b border-line p-5"><Users className="h-4 w-4 text-violet" /><h2 className="font-medium">Accounts</h2></div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-xs text-muted"><tr><th className="px-5 py-3 font-medium">Email</th><th className="px-5 py-3 font-medium">Role</th><th className="px-5 py-3 font-medium">Plan</th><th className="px-5 py-3 font-medium">Created</th></tr></thead>
            <tbody className="divide-y divide-line">
              {rows.map((user) => <tr key={user.id}><td className="px-5 py-3">{user.email}</td><td className="px-5 py-3"><span className="rounded-full bg-violet-soft px-2 py-1 text-xs text-violet">{user.role}</span></td><td className="px-5 py-3 text-muted">{user.subscription_tier}</td><td className="px-5 py-3 text-muted"><LocalTime value={user.created_at} dateOnly /></td></tr>)}
            </tbody>
          </table>
        </div>
      </section>

      {isSuperAdmin && <section className="mt-6 overflow-hidden rounded-2xl border border-line bg-elevated">
        <div className="border-b border-line p-5"><h2 className="font-medium">Recent application activity</h2><p className="mt-1 text-sm text-muted">Sign-in attempts and failures, AI generation, exports, insights, and billing events.</p></div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-xs text-muted"><tr><th className="px-5 py-3 font-medium">Time</th><th className="px-5 py-3 font-medium">Actor</th><th className="px-5 py-3 font-medium">Operation</th><th className="px-5 py-3 font-medium">Entity</th></tr></thead>
            <tbody className="divide-y divide-line">
              {activity.map((event) => <tr key={event.id}><td className="whitespace-nowrap px-5 py-3 text-muted"><LocalTime value={event.created_at} /></td><td className="px-5 py-3">{event.actor_id ? emails.get(event.actor_id) ?? "Account" : ((event.metadata as { email?: string } | null)?.email ?? "Visitor")}</td><td className="px-5 py-3"><span className={`rounded-full px-2 py-1 text-xs ${event.action.endsWith("_failed") ? "bg-danger/10 text-danger" : "bg-violet-soft text-violet"}`}>{event.action}</span>{(event.metadata as { error?: string; reason?: string } | null)?.error || (event.metadata as { reason?: string } | null)?.reason ? <span className="ml-2 text-xs text-muted">{(event.metadata as { error?: string; reason?: string }).error ?? (event.metadata as { reason?: string }).reason}</span> : null}</td><td className="px-5 py-3 text-muted">{event.entity_type ?? "—"}{event.entity_id ? ` · ${event.entity_id.slice(0, 8)}` : ""}</td></tr>)}
              {!activity.length && <tr><td colSpan={4} className="px-5 py-8 text-center text-sm text-muted">No activity has been recorded yet. New operations will appear here.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>}
    </div>
  );
}
