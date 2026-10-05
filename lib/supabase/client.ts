import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Database } from "@/types/database";
import { isSupabaseConfigured, SUPABASE_ANON_KEY, SUPABASE_URL } from "./config";

let browser: SupabaseClient<Database> | null = null;

/** Browser client (one per tab). Returns null until Supabase is configured. */
export function createClient(): SupabaseClient<Database> | null {
  if (!isSupabaseConfigured) return null;
  browser ??= createBrowserClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY);
  return browser;
}
