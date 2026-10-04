import { createClient } from "@/lib/supabase/server";
import { Database } from "@/types/database";

export type Content = Database["public"]["Tables"]["content"]["Row"];
export type InsertContent = Database["public"]["Tables"]["content"]["Insert"];
export type UpdateContent = Database["public"]["Tables"]["content"]["Update"];

export async function getContentByUserId(userId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("content")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

export async function getContentById(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("content")
    .select("*")
    .eq("id", id)
    .single();
  if (error) throw error;
  return data;
}

export async function createContent(content: InsertContent) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("content")
    .insert(content)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateContent(id: string, updates: UpdateContent) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("content")
    .update(updates)
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteContent(id: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("content")
    .delete()
    .eq("id", id);
  if (error) throw error;
}
