"use client";

import { useEffect, useState } from "react";

/** Formats a timestamp in the viewer's own time zone (server rendering would use UTC). */
export function LocalTime({ value, dateOnly = false }: { value: string; dateOnly?: boolean }) {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    const d = new Date(value);
    setText(dateOnly ? d.toLocaleDateString() : d.toLocaleString());
  }, [value, dateOnly]);
  return <time dateTime={value} suppressHydrationWarning>{text ?? "…"}</time>;
}
