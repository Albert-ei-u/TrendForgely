// Free short-video maker that runs entirely in the browser:
// images + Ken Burns motion + animated captions -> canvas -> MediaRecorder -> WebM/MP4.

export type Aspect = "9:16" | "1:1" | "16:9";

const SIZES: Record<Aspect, [number, number]> = {
  "9:16": [720, 1280],
  "1:1": [1080, 1080],
  "16:9": [1280, 720],
};

export type VideoOptions = {
  images: string[]; // data URLs or same-origin URLs
  captions: string[]; // one caption per scene
  title: string;
  aspect: Aspect;
  secondsPerScene?: number;
  watermark?: boolean;
};

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines.slice(0, 4);
}

function pickMimeType() {
  const types = ["video/mp4;codecs=avc1", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
  return types.find((t) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t)) ?? "video/webm";
}

export function splitIntoCaptions(text: string, count: number): string[] {
  const sentences = text
    .replace(/#\w+/g, "")
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 8);
  if (!sentences.length) return Array(count).fill(text.slice(0, 90));
  return Array.from({ length: count }, (_, i) => sentences[i % sentences.length].slice(0, 140));
}

export async function makeVideo(opts: VideoOptions, onProgress?: (p: number) => void): Promise<Blob> {
  const [W, H] = SIZES[opts.aspect];
  const per = (opts.secondsPerScene ?? 3.5) * 1000;
  const images = await Promise.all(opts.images.map(loadImage));
  if (!images.length) throw new Error("No images to build a video from");

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  const mimeType = pickMimeType();
  const stream = canvas.captureStream(30);
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 4_000_000 });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise<Blob>((r) => (recorder.onstop = () => r(new Blob(chunks, { type: mimeType.split(";")[0] }))));

  // Scenes: title card, then one per image.
  const scenes = images.length;
  const total = per * (scenes + 1);
  recorder.start();
  const start = performance.now();

  await new Promise<void>((resolve) => {
    const frame = () => {
      const t = performance.now() - start;
      if (t >= total) return resolve();
      onProgress?.(t / total);

      ctx.fillStyle = "#111";
      ctx.fillRect(0, 0, W, H);

      if (t < per) {
        // Title card
        const g = ctx.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, "#2563EB");
        g.addColorStop(1, "#2563EB");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        const fade = Math.min(1, t / 500);
        ctx.globalAlpha = fade;
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.font = `800 ${Math.round(W / 13)}px Inter, sans-serif`;
        const lines = wrap(ctx, opts.title, W * 0.85);
        lines.forEach((l, i) => ctx.fillText(l, W / 2, H / 2 + (i - (lines.length - 1) / 2) * (W / 11)));
        ctx.globalAlpha = 1;
      } else {
        const idx = Math.min(scenes - 1, Math.floor((t - per) / per));
        const local = ((t - per) % per) / per;
        const img = images[idx];

        // Ken Burns: slow zoom + pan, cover-fit
        const zoom = 1.05 + local * 0.12;
        const scale = Math.max(W / img.width, H / img.height) * zoom;
        const dw = img.width * scale;
        const dh = img.height * scale;
        const dx = (W - dw) / 2 + (idx % 2 ? -1 : 1) * local * W * 0.04;
        const dy = (H - dh) / 2;
        ctx.globalAlpha = Math.min(1, local * 4); // fade in
        ctx.drawImage(img, dx, dy, dw, dh);
        ctx.globalAlpha = 1;

        // Caption bar
        const caption = opts.captions[idx] ?? "";
        ctx.font = `700 ${Math.round(W / 22)}px Inter, sans-serif`;
        ctx.textAlign = "center";
        const lines = wrap(ctx, caption, W * 0.84);
        const lh = W / 17;
        const boxH = lines.length * lh + lh * 0.8;
        const y0 = H - boxH - H * 0.08;
        ctx.fillStyle = "rgba(0,0,0,0.55)";
        ctx.fillRect(W * 0.05, y0, W * 0.9, boxH);
        ctx.fillStyle = "#fff";
        lines.forEach((l, i) => ctx.fillText(l, W / 2, y0 + lh * (i + 1)));
      }

      if (opts.watermark) {
        ctx.save();
        ctx.globalAlpha = 0.25;
        ctx.fillStyle = "#fff";
        ctx.font = `800 ${Math.round(W / 9)}px Inter, sans-serif`;
        ctx.translate(W / 2, H / 2);
        ctx.rotate(-Math.PI / 8);
        ctx.textAlign = "center";
        ctx.fillText("TrendForgely", 0, 0);
        ctx.restore();
      }

      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });

  recorder.stop();
  onProgress?.(1);
  return done;
}
