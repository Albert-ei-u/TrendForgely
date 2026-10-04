// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

import { serve } from "https://deno.land/std@0.192.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

console.log("Hello from content-export!");

serve(async (req) => {
  try {
    const { contentId, format, userId } = await req.json();

    // Validate input
    if (!contentId || !format || !userId) {
      return new Response(JSON.stringify({ error: "Missing required fields" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Initialize Supabase client
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Get content from database
    const { data: content, error: contentError } = await supabase
      .from("content")
      .select("*")
      .eq("id", contentId)
      .eq("user_id", userId)
      .single();

    if (contentError || !content) {
      return new Response(JSON.stringify({ error: "Content not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    // TODO: Generate export file based on format
    // For now, create a simple text export
    const exportContent = `Title: ${content.title}\n\n${JSON.stringify(content.content_data, null, 2)}`;
    const fileData = new TextEncoder().encode(exportContent);

    // Upload to storage
    const fileName = `${contentId}/export.${format}`;
    const { data, error: uploadError } = await supabase.storage
      .from("exports")
      .upload(fileName, fileData, {
        contentType: format === "pdf" ? "application/pdf" : "text/plain",
        upsert: true,
      });

    if (uploadError) {
      console.error("Error uploading export:", uploadError);
      return new Response(JSON.stringify({ error: uploadError.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from("exports")
      .getPublicUrl(fileName);

    return new Response(JSON.stringify({ success: true, url: publicUrl }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error in content-export function:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});
