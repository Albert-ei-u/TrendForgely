"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { migrateLocalProjects } from "@/lib/library";
import type { AppRole } from "@/types/database";

type AuthState = {
  /** false until Supabase keys are set — the app then runs in "local only" mode. */
  configured: boolean;
  user: User | null;
  loading: boolean;
  credits: number | null;
  plan: "free" | "pro" | "studio";
  role: AppRole;
  refreshCredits: () => Promise<void>;
  refreshAccount: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState>({
  configured: false,
  user: null,
  loading: false,
  credits: null,
  plan: "free",
  role: "user",
  refreshCredits: async () => {},
  refreshAccount: async () => {},
  signOut: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const supabase = createClient();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [credits, setCredits] = useState<number | null>(null);
  const [plan, setPlan] = useState<"free" | "pro" | "studio">("free");
  const [role, setRole] = useState<AppRole>("user");

  const refreshCredits = useCallback(async () => {
    if (!supabase) return;
    const { data } = await supabase.from("credits").select("balance").eq("user_id", user?.id ?? "").maybeSingle();
    setCredits(data?.balance ?? 0);
  }, [supabase, user?.id]);

  const refreshAccount = useCallback(async () => {
    if (!supabase || !user) return;
    const { data } = await supabase.from("users").select("subscription_tier, role").eq("id", user.id).maybeSingle();
    setPlan(data?.subscription_tier ?? "free");
    setRole(data?.role ?? "user");
  }, [supabase, user]);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
      setLoading(false);
    }).catch(() => {
      setUser(null);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange(async (event, session) => {
      setUser(session?.user ?? null);
      if (event === "SIGNED_IN" && session?.user) {
        // Move projects made before signing in from this browser into the account.
        const moved = await migrateLocalProjects().catch(() => 0);
        if (moved > 0) toast.success(`Moved ${moved} project${moved === 1 ? "" : "s"} into your account.`);
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [supabase]);

  useEffect(() => {
    if (user) refreshCredits();
    else {
      setCredits(null);
      setPlan("free");
      setRole("user");
    }
    if (user) refreshAccount();
  }, [user, refreshCredits, refreshAccount]);

  const signOut = useCallback(async () => {
    await supabase?.auth.signOut();
    setUser(null);
    toast("Signed out");
  }, [supabase]);

  return (
    <AuthContext.Provider value={{ configured: isSupabaseConfigured, user, loading, credits, plan, role, refreshCredits, refreshAccount, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}
