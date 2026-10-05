import type { Project } from "./project";

export function slug(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "trendforgely";
}

function clickDownload(href: string, filename: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  clickDownload(url, filename);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/** Works for data URLs and for cloud (signed, cross-origin) URLs. */
export async function downloadUrl(url: string, filename: string) {
  if (url.startsWith("data:") || url.startsWith("blob:")) return clickDownload(url, filename);
  const res = await fetch(url);
  downloadBlob(await res.blob(), filename);
}

export function extFromDataUrl(d: string) {
  const m = d.match(/^data:image\/(\w+)/) ?? d.match(/\.(jpg|jpeg|png|webp)(\?|$)/i);
  return m ? (m[1].toLowerCase() === "jpeg" ? "jpg" : m[1].toLowerCase()) : "jpg";
}

export function textsAsFile(p: Project) {
  const parts = [
    `# ${p.topic}`,
    `Tone: ${p.tone}`,
    p.insights ? `Viral potential: ${p.insights.score}% · Best time: ${p.insights.bestUploadTime} · Tags: ${p.insights.tags.join(" ")}` : "",
    "",
    ...p.texts.filter((t) => t.text).map((t) => `## ${t.label}\n\n${t.text}\n`),
  ];
  return new Blob([parts.join("\n")], { type: "text/markdown" });
}
