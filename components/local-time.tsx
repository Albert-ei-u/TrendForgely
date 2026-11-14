"use client";

import { useEffect, useState } from "react";

/**
 * Shows a timestamp in the viewer's own time zone (taken from their device),
 * e.g. "14 Nov 2026, 19:35:57 CAT". Server rendering would use UTC instead.
 */
export function LocalTime({ value, dateOnly = false }: { value: string; dateOnly?: boolean }) {
  const [text, setText] = useState<string | null>(null);
  const [zone, setZone] = useState("");

  useEffect(() => {
    const d = new Date(value);
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    setZone(tz);
    setText(
      new Intl.DateTimeFormat("en-GB", dateOnly
        ? { day: "numeric", month: "short", year: "numeric", timeZone: tz }
        : { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", timeZoneName: "short", timeZone: tz }
      ).format(d),
    );
  }, [value, dateOnly]);

  return <time dateTime={value} title={zone ? `Your time zone: ${zone}` : undefined}>{text ?? "…"}</time>;
}
