import { createClient } from "@/lib/supabase/server";

export async function uploadFile(
  bucket: "avatars" | "content-media" | "thumbnails" | "exports",
  path: string,
  file: File | Blob
) {
  const supabase = await createClient();
  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(path, file, {
      upsert: true,
    });
  if (error) throw error;
  return data;
}

export async function getPublicUrl(
  bucket: "avatars" | "content-media" | "thumbnails" | "exports",
  path: string
) {
  const supabase = await createClient();
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}
