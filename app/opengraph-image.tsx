import { ImageResponse } from "next/og";

// The image shown when a TrendForgely link is shared (WhatsApp, X, LinkedIn, Slack…).
export const runtime = "edge";
export const alt = "TrendForgely — Catch the trend. Ship the content.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  const bars = [30, 42, 38, 56, 50, 72, 96];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#FFFFFF", padding: 72, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div style={{ width: 64, height: 64, borderRadius: 20, background: "#2563EB", display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
              <div style={{ width: 22, height: 22, borderRadius: 11, background: "#F97316", position: "absolute", right: 10, bottom: 10 }} />
              <div style={{ color: "white", fontSize: 40, fontWeight: 800, marginRight: 10 }}>F</div>
            </div>
            <div style={{ fontSize: 40, fontWeight: 700, color: "#0F0F10", display: "flex" }}>
              trend<span style={{ color: "#2563EB" }}>forgely</span>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 76, fontWeight: 800, color: "#0F0F10", lineHeight: 1.05 }}>Catch the trend.</div>
            <div style={{ fontSize: 76, fontWeight: 800, color: "#2563EB", lineHeight: 1.05 }}>Ship the content.</div>
            <div style={{ fontSize: 28, color: "#6B6B76", marginTop: 24, maxWidth: 640 }}>
              Live trends turned into scripts, captions, thumbnails and short videos for every platform.
            </div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 14, paddingBottom: 8 }}>
          {bars.map((h, i) => (
            <div key={i} style={{ width: 34, height: h * 4.2, borderRadius: 10, background: i === bars.length - 1 ? "#F97316" : i > 3 ? "#2563EB" : "#E8EEFD" }} />
          ))}
        </div>
      </div>
    ),
    size
  );
}
