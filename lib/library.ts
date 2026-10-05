// Saved projects.
// - Signed in (Supabase configured): stored in the database; images in the private "assets" bucket.
// - Signed out / not configured: stored in this browser (IndexedDB).
// The rest of the app only uses listProjects / getSaved / putProject / deleteProject.

import type { GeneratedText, Project } from "./project";
import { createClient } from "./supabase/client";
import { PLATFORMS } from "./ai/prompts";
import type { Platform } from "@/types/database";

export type SavedProject = Project & { id: string; updatedAt: string; paid?: boolean };

export const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
      });

export const isUuid = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);

// ───────────────────────── Local (IndexedDB) ─────────────────────────

const DB = "trendforgely";
const STORE = "projects";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

const local = {
  async list(): Promise<SavedProject[]> {
    const all = await tx<SavedProject[]>("readonly", (s) => s.getAll() as IDBRequest<SavedProject[]>);
    return all.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },
  get: (id: string) => tx<SavedProject | undefined>("readonly", (s) => s.get(id) as IDBRequest<SavedProject | undefined>),
  put: (p: SavedProject) => tx("readwrite", (s) => s.put({ ...p, video: undefined, updatedAt: new Date().toISOString() })),
  remove: (id: string) => tx("readwrite", (s) => s.delete(id)),
};

// ───────────────────────── Cloud (Supabase) ─────────────────────────

const BUCKET = "assets";

async function cloudUser() {
  const supabase = createClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.user ? { supabase, uid: data.session.user.id } : null;
}

function dataUrlToBlob(dataUrl: string) {
  const [meta, b64] = dataUrl.split(",");
  const mime = meta.match(/data:(.*?);/)?.[1] ?? "image/jpeg";
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

function quickHash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i += 97) h = (h * 31 + s.charCodeAt(i)) | 0;
  return (Math.abs(h) + s.length).toString(36);
}

// Remembers which images were already uploaded this session, to avoid re-uploading on every save.
const uploaded = new Set<string>();

type CloudRow = {
  id: string;
  topic: string;
  tone: string;
  instructions: string;
  platforms: string[];
  aspect: string;
  insights: unknown;
  status: string;
  updated_at: string;
  project_texts: { platform: string; body: string; max_chars: number }[];
  assets: { kind: string; storage_path: string; created_at: string }[];
};

async function toSaved(rows: CloudRow[]): Promise<SavedProject[]> {
  const supabase = createClient()!;
  const paths = rows.flatMap((r) => r.assets.filter((a) => a.kind !== "video").map((a) => a.storage_path));
  const signed = new Map<string, string>();
  if (paths.length) {
    const { data } = await supabase.storage.from(BUCKET).createSignedUrls(paths, 60 * 60);
    data?.forEach((d) => d.path && d.signedUrl && signed.set(d.path, d.signedUrl));
  }
  return rows.map((r) => {
    const byTime = [...r.assets].sort((a, b) => a.created_at.localeCompare(b.created_at));
    const thumb = byTime.find((a) => a.kind === "thumbnail");
    const texts: GeneratedText[] = r.project_texts.map((t) => ({
      platform: t.platform,
      label: PLATFORMS[t.platform as Platform]?.label ?? t.platform,
      maxChars: t.max_chars,
      text: t.body,
    }));
    return {
      id: r.id,
      topic: r.topic,
      tone: r.tone,
      instructions: r.instructions,
      platforms: r.platforms,
      aspect: r.aspect,
      insights: (r.insights as Project["insights"]) ?? undefined,
      texts,
      thumbnail: thumb ? signed.get(thumb.storage_path) : undefined,
      variations: byTime.filter((a) => a.kind === "art").map((a) => signed.get(a.storage_path)).filter(Boolean) as string[],
      updatedAt: r.updated_at,
      paid: r.status === "exported",
    };
  });
}

const SELECT = "id, topic, tone, instructions, platforms, aspect, insights, status, updated_at, project_texts(platform, body, max_chars), assets(kind, storage_path, created_at)";

const cloud = {
  async list(): Promise<SavedProject[]> {
    const supabase = createClient()!;
    const { data, error } = await supabase.from("projects").select(SELECT).order("updated_at", { ascending: false });
    if (error) throw error;
    return toSaved((data ?? []) as unknown as CloudRow[]);
  },

  async get(id: string): Promise<SavedProject | undefined> {
    if (!isUuid(id)) return undefined;
    const supabase = createClient()!;
    const { data } = await supabase.from("projects").select(SELECT).eq("id", id).maybeSingle();
    return data ? (await toSaved([data as unknown as CloudRow]))[0] : undefined;
  },

  async put(p: SavedProject, uid: string) {
    const supabase = createClient()!;
    const { error } = await supabase.from("projects").upsert({
      id: p.id,
      user_id: uid,
      topic: p.topic,
      tone: p.tone,
      instructions: p.instructions,
      platforms: p.platforms,
      aspect: (p.aspect as "9:16" | "1:1" | "16:9") ?? "9:16",
      insights: p.insights ?? null,
    });
    if (error) throw error;

    const texts = p.texts.filter((t) => t.text && t.platform in PLATFORMS);
    if (texts.length) {
      await supabase.from("project_texts").upsert(
        texts.map((t) => ({ project_id: p.id, platform: t.platform as Platform, body: t.text!, max_chars: t.maxChars })),
        { onConflict: "project_id,platform" }
      );
    }

    // Upload images that are new (data URLs). Signed URLs are already stored.
    const images: { kind: "thumbnail" | "art"; src: string }[] = [
      ...(p.thumbnail ? [{ kind: "thumbnail" as const, src: p.thumbnail }] : []),
      ...p.variations.map((src) => ({ kind: "art" as const, src })),
    ].filter((x) => x.src.startsWith("data:"));
    const fresh = images.filter((x) => !uploaded.has(`${p.id}:${quickHash(x.src)}`));
    if (!fresh.length) return;

    // Replace the stored set for each kind that changed.
    for (const kind of Array.from(new Set(fresh.map((f) => f.kind)))) {
      const { data: old } = await supabase.from("assets").select("id, storage_path").eq("project_id", p.id).eq("kind", kind);
      if (old?.length) {
        await supabase.storage.from(BUCKET).remove(old.map((o) => o.storage_path));
        await supabase.from("assets").delete().in("id", old.map((o) => o.id));
      }
      const all = images.filter((x) => x.kind === kind);
      for (let i = 0; i < all.length; i++) {
        const blob = dataUrlToBlob(all[i].src);
        const ext = blob.type.split("/")[1]?.replace("jpeg", "jpg") ?? "jpg";
        const path = `${uid}/${p.id}/${kind}-${i + 1}-${quickHash(all[i].src)}.${ext}`;
        const up = await supabase.storage.from(BUCKET).upload(path, blob, { upsert: true, contentType: blob.type });
        if (up.error) continue;
        await supabase.from("assets").insert({ project_id: p.id, user_id: uid, kind, storage_path: path, mime_type: blob.type, bytes: blob.size });
        uploaded.add(`${p.id}:${quickHash(all[i].src)}`);
      }
    }
  },

  async remove(id: string, uid: string) {
    const supabase = createClient()!;
    const { data: files } = await supabase.storage.from(BUCKET).list(`${uid}/${id}`);
    if (files?.length) await supabase.storage.from(BUCKET).remove(files.map((f) => `${uid}/${id}/${f.name}`));
    const { error } = await supabase.from("projects").delete().eq("id", id);
    if (error) throw error;
  },
};

// ───────────────────────── Public API ─────────────────────────

export async function listProjects(): Promise<SavedProject[]> {
  return (await cloudUser()) ? cloud.list() : local.list();
}

export async function getSaved(id: string): Promise<SavedProject | undefined> {
  return (await cloudUser()) ? (await cloud.get(id)) ?? local.get(id) : local.get(id);
}

// Studio saves on every edit; batch cloud writes per project.
const timers = new Map<string, ReturnType<typeof setTimeout>>();

export async function putProject(p: SavedProject) {
  const u = await cloudUser();
  if (!u) return local.put(p);
  clearTimeout(timers.get(p.id));
  return new Promise<void>((resolve, reject) => {
    timers.set(
      p.id,
      setTimeout(() => {
        timers.delete(p.id);
        cloud.put({ ...p, id: isUuid(p.id) ? p.id : newId() }, u.uid).then(resolve, reject);
      }, 1200)
    );
  });
}

export async function deleteProject(id: string) {
  const u = await cloudUser();
  if (u && isUuid(id)) await cloud.remove(id, u.uid).catch(() => {});
  await local.remove(id).catch(() => {});
}

/** After sign-in: move this browser's projects into the account. Returns how many moved. */
export async function migrateLocalProjects(): Promise<number> {
  const u = await cloudUser();
  if (!u) return 0;
  const items = await local.list().catch(() => [] as SavedProject[]);
  let moved = 0;
  for (const p of items) {
    try {
      await cloud.put({ ...p, id: isUuid(p.id) ? p.id : newId() }, u.uid);
      await local.remove(p.id);
      moved++;
    } catch {
      // keep it locally if the upload failed; we'll retry next sign-in
    }
  }
  return moved;
}

/** Marks a project exported locally (used when accounts aren't configured). */
export async function markExportedLocally(id: string) {
  const p = await local.get(id);
  if (p) await local.put({ ...p, paid: true });
}
