// The current "forging project", shared between Studio and Checkout.

export type GeneratedText = {
  platform: string;
  label: string;
  maxChars: number;
  text?: string;
  error?: string;
};

export type Project = {
  id?: string;
  topic: string;
  tone: string;
  instructions: string;
  platforms: string[];
  texts: GeneratedText[];
  insights?: { score: number; bestUploadTime: string; tags: string[] };
  thumbnail?: string;
  variations: string[];
  aspect?: string;
  video?: { url: string; mimeType: string };
};

const KEY = "tf-project";

// Video blobs can't go in storage; keep them in memory across client navigation.
let videoBlob: Blob | null = null;
export const setVideoBlob = (b: Blob | null) => (videoBlob = b);
export const getVideoBlob = () => videoBlob;

export function saveProject(p: Project) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...p, video: undefined }));
  } catch {
    // Images can exceed the quota; keep the text at least.
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ ...p, thumbnail: undefined, variations: [], video: undefined }));
    } catch {}
  }
}

export function loadProject(): Project | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Project) : null;
  } catch {
    return null;
  }
}

export function countAssets(p: Pick<Project, "texts" | "thumbnail" | "variations" | "video">) {
  return p.texts.filter((t) => t.text).length + (p.thumbnail ? 1 : 0) + p.variations.length + (p.video ? 1 : 0);
}
