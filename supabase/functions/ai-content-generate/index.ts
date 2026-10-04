// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

import { serve } from "https://deno.land/std@0.192.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

console.log("Hello from Functions!");

serve(async (req) => {
  try {
    const { prompt, contentId, userId } = await req.json();

    // Validate input
    if (!prompt || !contentId || !userId) {
      return new Response(JSON.stringify({ error: "Missing required fields" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Initialize Supabase client with service role key
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // TODO: Call AI API here (OpenAI, Anthropic, etc.)
    // For now, return mock content
    const mockAiResponse = {
      text: `Generated content based on prompt: "${prompt}"`,
      createdAt: new Date().toISOString(),
    };

    // Update content in database
    const { error } = await supabase
      .from("content")
      .update({ content_data: mockAiResponse, updated_at: new Date().toISOString() })
      .eq("id", contentId)
      .eq("user_id", userId);

    if (error) {
      console.error("Error updating content:", error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ success: true, data: mockAiResponse }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error in ai-content-generate function:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});
