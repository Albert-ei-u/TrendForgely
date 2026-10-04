import type { ChatMessage } from "./text";

export const PLATFORMS = {
  youtube: { label: "YouTube Script", maxChars: 2000, guide: "a YouTube video script with a strong 3-second hook, clear sections, and a call to subscribe" },
  tiktok: { label: "TikTok Caption", maxChars: 300, guide: "a punchy TikTok caption with emojis and 3-5 trending hashtags" },
  instagram: { label: "Instagram Caption", maxChars: 2200, guide: "an Instagram caption with a hook line, short paragraphs, emojis, and 5-10 hashtags" },
  twitter: { label: "Twitter/X Thread", maxChars: 1400, guide: "a Twitter/X thread of 4-6 numbered tweets, each under 280 characters" },
  blog: { label: "Blog Intro", maxChars: 1500, guide: "a blog post title and engaging introduction (2-3 paragraphs)" },
  podcast: { label: "Podcast Script", maxChars: 2500, guide: "a podcast episode opener and talking-points outline" },
  linkedin: { label: "LinkedIn Post", maxChars: 1300, guide: "a professional LinkedIn post with a hook, insight, and a question to drive comments" },
  facebook: { label: "Facebook Post", maxChars: 800, guide: "a friendly, shareable Facebook post" },
} as const;

export type Platform = keyof typeof PLATFORMS;

export const TONES = [
  "Professional", "Funny", "Inspirational", "Informative",
  "Conversational", "Sarcastic", "Storytelling", "Educational", "Witty",
] as const;

export type Tone = (typeof TONES)[number];

const SYSTEM =
  "You are TrendForgely, an expert social media copywriter who turns trending topics into viral content. " +
  "Write ready-to-post content only: no preamble, no explanations, no markdown headings unless the format needs them.";

export function contentPrompt(params: {
  topic: string;
  platform: Platform;
  tone: string;
  instructions?: string;
}): ChatMessage[] {
  const p = PLATFORMS[params.platform];
  return [
    { role: "system", content: SYSTEM },
    {
      role: "user",
      content:
        `Topic: ${params.topic}\n` +
        `Write ${p.guide}.\n` +
        `Tone: ${params.tone}.\n` +
        `Keep it under ${p.maxChars} characters.` +
        (params.instructions ? `\nExtra instructions from the creator: ${params.instructions}` : ""),
    },
  ];
}

export function viralScorePrompt(topic: string): ChatMessage[] {
  return [
    { role: "system", content: "You analyze social media trends. Reply in JSON only." },
    {
      role: "user",
      content:
        `Rate the viral potential of content about "${topic}" right now.\n` +
        `Return JSON: {"score": <0-100>, "bestUploadTime": "<e.g. 3 PM - 6 PM>", "tags": ["#tag1", "#tag2", "#tag3"]}`,
    },
  ];
}

export function imagePromptFor(topic: string): ChatMessage[] {
  return [
    { role: "system", content: "You write short, vivid prompts for an AI image generator. Reply with the prompt only." },
    { role: "user", content: `Describe one striking visual scene (under 40 words, no text in image) representing: ${topic}` },
  ];
}
