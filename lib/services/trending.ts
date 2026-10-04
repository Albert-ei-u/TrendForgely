import { createClient } from "@/lib/supabase/server";
import { Database } from "@/types/database";

export type TrendingTopic = Database["public"]["Tables"]["trending_topics"]["Row"];

export async function getTrendingTopics(limit: number = 50) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trending_topics")
    .select("*")
    .order("score", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data;
}
