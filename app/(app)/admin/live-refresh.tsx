"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function AdminLiveRefresh() {
  const router = useRouter();

  useEffect(() => {
    const timer = window.setInterval(() => router.refresh(), 15000);
    return () => window.clearInterval(timer);
  }, [router]);

  return <span className="text-xs text-muted">Auto-refreshes every 15 seconds</span>;
}
