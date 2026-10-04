// Free image generation.
// 1. Hugging Face Inference (FLUX.1-schnell, Apache-2.0) when HF_TOKEN is set
// 2. Pollinations.ai (free, no key) as fallback

export type ImageStyle = "kawaii" | "realistic" | "minimalist" | "bold" | "thumbnail";

export type ImageOptions = {
  width?: number;
  height?: number;
  style?: ImageStyle;
  seed?: number;
};

const STYLE_PROMPTS: Record<ImageStyle, string> = {
  kawaii: "cute kawaii style, soft pastel colors, rounded shapes, adorable, clean background",
  realistic: "photorealistic, natural lighting, high detail, 35mm photo",
  minimalist: "minimalist flat design, lots of negative space, simple shapes, muted palette",
  bold: "bold vibrant colors, high contrast, dynamic composition, eye-catching",
  thumbnail:
    "eye-catching YouTube thumbnail composition, cinematic lighting, strong focal subject, warm tones, no text",
};

export function buildImagePrompt(prompt: string, style?: ImageStyle) {
  return style ? `${prompt}, ${STYLE_PROMPTS[style]}` : prompt;
}

export type GeneratedImage = { bytes: ArrayBuffer; contentType: string; provider: string };

async function huggingFace(prompt: string, opts: ImageOptions): Promise<GeneratedImage> {
  const token = process.env.HF_TOKEN;
  if (!token) throw new Error("HF_TOKEN is not set");
  const model = process.env.HF_IMAGE_MODEL || "black-forest-labs/FLUX.1-schnell";

  const res = await fetch(`https://router.huggingface.co/hf-inference/models/${model}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      inputs: prompt,
      parameters: { width: opts.width ?? 1024, height: opts.height ?? 1024, seed: opts.seed },
    }),
  });
  if (!res.ok) throw new Error(`HF ${res.status}: ${await res.text()}`);
  return {
    bytes: await res.arrayBuffer(),
    contentType: res.headers.get("content-type") || "image/jpeg",
    provider: "huggingface",
  };
}

async function pollinations(prompt: string, opts: ImageOptions): Promise<GeneratedImage> {
  const params = new URLSearchParams({
    width: String(opts.width ?? 1024),
    height: String(opts.height ?? 1024),
    nologo: "true",
    seed: String(opts.seed ?? Math.floor(Math.random() * 1e6)),
  });
  const res = await fetch(`https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?${params}`);
  if (!res.ok) throw new Error(`Pollinations ${res.status}`);
  return {
    bytes: await res.arrayBuffer(),
    contentType: res.headers.get("content-type") || "image/jpeg",
    provider: "pollinations",
  };
}

export async function generateImage(prompt: string, opts: ImageOptions = {}): Promise<GeneratedImage> {
  const fullPrompt = buildImagePrompt(prompt, opts.style);
  const providers = process.env.HF_TOKEN ? [huggingFace, pollinations] : [pollinations];

  const errors: string[] = [];
  for (const provider of providers) {
    try {
      return await provider(fullPrompt, opts);
    } catch (e) {
      errors.push((e as Error).message);
    }
  }
  throw new Error(`Image generation failed. ${errors.join(" | ")}`);
}
