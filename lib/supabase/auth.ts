import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

/** Reads the authenticated user from the server-side Supabase session cookie. */
export async function getAuthContext() {
  if (!isSupabaseConfigured) return { supabase: null, user: null };

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return { supabase, user: data.user };
}
