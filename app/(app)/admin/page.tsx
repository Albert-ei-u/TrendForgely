import { redirect } from "next/navigation";
import { ShieldCheck, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getAppRole } from "@/lib/supabase/authorization";

export default async function AdminPage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login?next=/admin");

  const role = await getAppRole(auth.user.id);
  if (role !== "admin") redirect("/dashboard");

  const { data: users } = await supabase
    .from("users")
    .select("id, email, role, subscription_tier, created_at")
    .order("created_at", { ascending: false })
    .limit(50);

  const rows = users ?? [];
  const admins = rows.filter((user) => user.role === "admin").length;

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-8">
        <p className="mb-1 flex items-center gap-1.5 text-xs font-medium text-violet"><ShieldCheck className="h-3.5 w-3.5" /> Administration</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight">Admin dashboard</h1>
        <p className="mt-1 text-sm text-muted">Manage accounts and monitor the TrendForgely workspace.</p>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <section className="rounded-2xl border border-line bg-elevated p-5"><p className="text-xs font-medium text-muted">Profiles</p><p className="mt-2 font-display text-3xl font-semibold">{rows.length}</p><p className="text-sm text-muted">Showing up to 50 accounts</p></section>
        <section className="rounded-2xl border border-line bg-elevated p-5"><p className="text-xs font-medium text-muted">Administrators</p><p className="mt-2 font-display text-3xl font-semibold">{admins}</p><p className="text-sm text-muted">Role-protected accounts</p></section>
      </div>

      <section className="overflow-hidden rounded-2xl border border-line bg-elevated">
        <div className="flex items-center gap-2 border-b border-line p-5"><Users className="h-4 w-4 text-violet" /><h2 className="font-medium">Accounts</h2></div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-xs text-muted"><tr><th className="px-5 py-3 font-medium">Email</th><th className="px-5 py-3 font-medium">Role</th><th className="px-5 py-3 font-medium">Plan</th><th className="px-5 py-3 font-medium">Created</th></tr></thead>
            <tbody className="divide-y divide-line">
              {rows.map((user) => <tr key={user.id}><td className="px-5 py-3">{user.email}</td><td className="px-5 py-3"><span className="rounded-full bg-violet-soft px-2 py-1 text-xs text-violet">{user.role}</span></td><td className="px-5 py-3 text-muted">{user.subscription_tier}</td><td className="px-5 py-3 text-muted">{new Date(user.created_at).toLocaleDateString()}</td></tr>)}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
