import { NextResponse } from "next/server";
import { LIMITS, rateLimit } from "@/lib/rate-limit";
import { generateImage, type ImageStyle } from "@/lib/ai/image";
import { generateText } from "@/lib/ai/text";
import { imagePromptFor } from "@/lib/ai/prompts";

export const runtime = "nodejs";
export const maxDuration = 60;

const SIZES = {
  "16:9": { width: 1280, height: 720 },
  "9:16": { width: 720, height: 1280 },
  "1:1": { width: 1024, height: 1024 },
} as const;

// Returns the image as a data URL so the client can show it, watermark it, or use it in a video.
export async function POST(req: Request) {
  const limited = rateLimit(req, LIMITS.image);
  if (limited) return limited;

  try {
    const { topic, prompt, style, aspect, seed } = await req.json();
    if (!topic && !prompt) {
      return NextResponse.json({ error: "topic or prompt is required" }, { status: 400 });
    }

    // Turn a trend title into a good visual prompt (falls back to the raw topic).
    let visual = prompt as string | undefined;
    if (!visual) {
      try {
        visual = (await generateText(imagePromptFor(topic), { maxTokens: 120 })).trim();
      } catch {
        visual = topic;
      }
    }

    const size = SIZES[(aspect as keyof typeof SIZES) || "1:1"] ?? SIZES["1:1"];
    const img = await generateImage(visual!, { ...size, style: style as ImageStyle, seed });
    const base64 = Buffer.from(img.bytes).toString("base64");

    return NextResponse.json({
      image: `data:${img.contentType};base64,${base64}`,
      prompt: visual,
      provider: img.provider,
    });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
