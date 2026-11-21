import "server-only";

import { NextResponse } from "next/server";
import { createClient } from "./server";
import type { AppRole } from "@/types/database";

export async function getAppRole(userId: string): Promise<AppRole> {
  const supabase = await createClient();
  const { data } = await supabase.from("users").select("role").eq("id", userId).maybeSingle();
  return data?.role ?? "user";
}

/** Use at the top of admin-only route handlers. Allows both admin and super_admin. */
export async function requireAdmin() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { response: NextResponse.json({ error: "Please sign in." }, { status: 401 }), user: null, role: "user" as AppRole };

  const role = await getAppRole(auth.user.id);
  if (role !== "admin" && role !== "super_admin") {
    return { response: NextResponse.json({ error: "Admin access required." }, { status: 403 }), user: null, role };
  }
  return { response: null, user: auth.user, role };
}

export async function requireSuperAdmin() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { response: NextResponse.json({ error: "Please sign in." }, { status: 401 }), user: null };

  const role = await getAppRole(auth.user.id);
  if (role !== "super_admin") {
    return { response: NextResponse.json({ error: "Super admin access required." }, { status: 403 }), user: null };
  }
  return { response: null, user: auth.user };
}
