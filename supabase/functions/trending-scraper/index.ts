// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

import { serve } from "https://deno.land/std@0.192.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

console.log("Hello from trending-scraper!");

serve(async (req) => {
  try {
    // Initialize Supabase client with service role key
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // TODO: Fetch trending topics from external APIs (Twitter/X, Reddit, etc.)
    // For now, insert mock trending topics
    const mockTrendingTopics = [
      {
        topic: "AI Technology",
        score: 95,
        image_url: "https://coresg-normal.trae.ai/api/v1/text-to-image?prompt=AI%20technology%20concept&image_size=square",
        source: "Mock Source",
        category: "Technology",
      },
      {
        topic: "Web Development",
        score: 87,
        image_url: "https://coresg-normal.trae.ai/api/v1/text-to-image?prompt=web%20development%20coding&image_size=square",
        source: "Mock Source",
        category: "Technology",
      },
      {
        topic: "Digital Marketing",
        score: 79,
        image_url: "https://coresg-normal.trae.ai/api/v1/text-to-image?prompt=digital%20marketing%20strategy&image_size=square",
        source: "Mock Source",
        category: "Business",
      },
    ];

    // Insert or update trending topics
    for (const topic of mockTrendingTopics) {
      await supabase
        .from("trending_topics")
        .upsert({
          ...topic,
          updated_at: new Date().toISOString(),
        }, {
          onConflict: "topic",
        });
    }

    return new Response(JSON.stringify({ success: true, topics: mockTrendingTopics }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error in trending-scraper function:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});
