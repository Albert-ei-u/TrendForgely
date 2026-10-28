// Accounts and cloud sync switch on automatically once these are set in .env.local.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

const hasValidSupabaseUrl = (() => {
  try {
    const url = new URL(SUPABASE_URL);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
})();

export const isSupabaseConfigured = Boolean(
  hasValidSupabaseUrl &&
  SUPABASE_ANON_KEY &&
  !SUPABASE_URL.includes("your-project") &&
  SUPABASE_ANON_KEY !== "your-anon-key"
);
