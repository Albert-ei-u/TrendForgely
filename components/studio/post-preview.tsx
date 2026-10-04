"use client";

import { Bookmark, Heart, MessageCircle, Repeat2, Send, Share2, ThumbsUp, Play, Mic } from "lucide-react";

/*
  Shows generated copy the way it will look when posted on each platform.
  Uses the project's thumbnail/art when available.
*/

function Avatar({ size = 32 }: { size?: number }) {
  return (
    <span className="grid shrink-0 place-items-center rounded-full bg-violet text-[10px] font-bold text-white" style={{ width: size, height: size }}>
      TF
    </span>
  );
}

function Media({ src, className }: { src?: string; className: string }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" className={`${className} object-cover`} />
  ) : (
    <div className={`${className} grid place-items-center bg-violet-soft text-xs text-violet`}>Generate a thumbnail to see it here</div>
  );
}

const firstLine = (t: string) => t.split(/\n|(?<=[.!?])\s/)[0].slice(0, 90);
const tagsOf = (t: string) => (t.match(/#\w+/g) ?? []).slice(0, 6).join(" ");
const stripTags = (t: string) => t.replace(/#\w+/g, "").trim();

export function PostPreview({ platform, text, image, topic }: { platform: string; text: string; image?: string; topic: string }) {
  const body = stripTags(text);
  const tags = tagsOf(text);

  switch (platform) {
    case "youtube":
      return (
        <div className="p-4">
          <div className="relative">
            <Media src={image} className="aspect-video w-full rounded-xl" />
            <span className="absolute bottom-2 right-2 rounded bg-black/75 px-1.5 text-[10px] text-white">8:42</span>
          </div>
          <div className="mt-3 flex gap-3">
            <Avatar />
            <div className="min-w-0">
              <p className="line-clamp-2 text-sm font-semibold leading-snug">{topic}</p>
              <p className="text-xs text-muted">Your channel · 0 views · just now</p>
              <p className="mt-2 line-clamp-3 text-xs text-fg/80">{body}</p>
            </div>
          </div>
        </div>
      );
    case "tiktok":
      return (
        <div className="grid place-items-center p-4">
          <div className="relative aspect-[9/16] w-44 overflow-hidden rounded-2xl border-4 border-fg bg-fg">
            <Media src={image} className="absolute inset-0 h-full w-full" />
            <div className="absolute inset-0 bg-black/25" />
            <p className="absolute inset-x-3 top-1/4 rounded bg-white px-2 py-1 text-center text-[10px] font-bold leading-tight text-fg">{firstLine(body)}</p>
            <div className="absolute bottom-3 right-2 flex flex-col gap-3 text-white">
              <Heart className="h-4 w-4" /><MessageCircle className="h-4 w-4" /><Share2 className="h-4 w-4" />
            </div>
            <div className="absolute bottom-3 left-2 right-8 text-white">
              <p className="text-[10px] font-semibold">@you</p>
              <p className="line-clamp-3 text-[9px] leading-snug">{body} <b>{tags}</b></p>
            </div>
          </div>
        </div>
      );
    case "instagram":
      return (
        <div className="mx-auto max-w-xs p-4">
          <div className="overflow-hidden rounded-xl border border-line">
            <div className="flex items-center gap-2 p-2.5"><Avatar size={26} /><span className="text-xs font-semibold">you</span></div>
            <Media src={image} className="aspect-square w-full" />
            <div className="p-2.5">
              <div className="mb-1.5 flex gap-3"><Heart className="h-4 w-4" /><MessageCircle className="h-4 w-4" /><Send className="h-4 w-4" /><Bookmark className="ml-auto h-4 w-4" /></div>
              <p className="line-clamp-4 text-xs leading-snug"><b>you</b> {body} <span className="text-violet">{tags}</span></p>
            </div>
          </div>
        </div>
      );
    case "twitter":
      return (
        <div className="space-y-0 p-4">
          {text.split(/\n+/).filter((l) => l.trim()).slice(0, 4).map((line, i, arr) => (
            <div key={i} className="relative flex gap-3 pb-3">
              {i < arr.length - 1 && <span className="absolute bottom-0 left-[15px] top-9 w-0.5 bg-line" />}
              <Avatar />
              <div className="min-w-0">
                <p className="text-xs"><b>You</b> <span className="text-muted">@you · now</span></p>
                <p className="mt-0.5 text-sm leading-snug">{line}</p>
                <div className="mt-1 flex gap-5 text-muted"><MessageCircle className="h-3.5 w-3.5" /><Repeat2 className="h-3.5 w-3.5" /><Heart className="h-3.5 w-3.5" /></div>
              </div>
            </div>
          ))}
        </div>
      );
    case "linkedin":
    case "facebook":
      return (
        <div className="p-4">
          <div className="rounded-xl border border-line p-3">
            <div className="mb-2 flex items-center gap-2"><Avatar size={36} /><div><p className="text-sm font-semibold">You</p><p className="text-[11px] text-muted">Just now</p></div></div>
            <p className="line-clamp-6 whitespace-pre-line text-sm leading-relaxed">{body}</p>
            {tags && <p className="mt-1 text-sm text-violet">{tags}</p>}
            {image && <Media src={image} className="mt-3 aspect-video w-full rounded-lg" />}
            <div className="mt-3 flex gap-4 border-t border-line pt-2 text-xs text-muted">
              <span className="flex items-center gap-1"><ThumbsUp className="h-3.5 w-3.5" /> Like</span>
              <span className="flex items-center gap-1"><MessageCircle className="h-3.5 w-3.5" /> Comment</span>
              <span className="flex items-center gap-1"><Repeat2 className="h-3.5 w-3.5" /> Share</span>
            </div>
          </div>
        </div>
      );
    case "podcast":
      return (
        <div className="p-4">
          <div className="rounded-xl bg-fg p-4 text-white">
            <div className="flex gap-3">
              <Media src={image} className="h-14 w-14 shrink-0 rounded-lg" />
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-white/60">New episode</p>
                <p className="line-clamp-2 text-sm font-semibold">{topic}</p>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-white text-fg"><Play className="h-3.5 w-3.5 fill-current" /></span>
              <div className="h-1 flex-1 rounded-full bg-white/20"><div className="h-full w-1/4 rounded-full bg-pink" /></div>
              <Mic className="h-4 w-4 text-white/60" />
            </div>
            <p className="mt-3 line-clamp-4 text-xs text-white/75">{body}</p>
          </div>
        </div>
      );
    default:
      return (
        <div className="p-4">
          <div className="overflow-hidden rounded-xl border border-line">
            {image && <Media src={image} className="h-28 w-full" />}
            <div className="p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-violet">Blog · 4 min read</p>
              <p className="mt-1 font-display text-base font-semibold leading-snug">{firstLine(body) || topic}</p>
              <p className="mt-2 line-clamp-4 text-sm text-muted">{body}</p>
            </div>
          </div>
        </div>
      );
  }
}
