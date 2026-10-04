import type { Project } from "./project";

export function slug(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "trendforgely";
}

export function downloadUrl(url: string, filename: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  downloadUrl(url, filename);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export function extFromDataUrl(d: string) {
  const m = d.match(/^data:image\/(\w+)/);
  return m ? (m[1] === "jpeg" ? "jpg" : m[1]) : "png";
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
