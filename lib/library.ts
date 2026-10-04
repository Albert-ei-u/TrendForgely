// Saved projects, stored in the browser (IndexedDB) until Supabase sync is added.
import type { Project } from "./project";

export type SavedProject = Project & { id: string; updatedAt: string; paid?: boolean };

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

export async function listProjects(): Promise<SavedProject[]> {
  const all = await tx<SavedProject[]>("readonly", (s) => s.getAll() as IDBRequest<SavedProject[]>);
  return all.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getSaved(id: string) {
  return tx<SavedProject | undefined>("readonly", (s) => s.get(id) as IDBRequest<SavedProject | undefined>);
}

export async function putProject(p: SavedProject) {
  await tx("readwrite", (s) => s.put({ ...p, video: undefined, updatedAt: new Date().toISOString() }));
}

export async function deleteProject(id: string) {
  await tx("readwrite", (s) => s.delete(id));
}

export const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
