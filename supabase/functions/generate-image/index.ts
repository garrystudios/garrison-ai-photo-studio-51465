import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get user from auth header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization header" }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      {
        global: {
          headers: { Authorization: authHeader },
        },
      }
    );

    const {
      data: { user },
    } = await supabaseClient.auth.getUser();

    if (!user) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const { prompt, imageData, isEdit } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    console.log("Received request from user:", user.id);
    console.log("Prompt:", prompt);
    console.log("Has attached image:", !!imageData);
    console.log("Is edit operation:", isEdit);

    // Check user's subscription and usage
    const { data: subscription, error: subError } = await supabaseClient
      .from("user_subscriptions")
      .select("*")
      .eq("user_id", user.id)
      .single();

    if (subError || !subscription) {
      return new Response(
        JSON.stringify({ error: "Subscription not found" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Check if user has quota
    const usageType = isEdit ? "edits" : "generations";
    const usedCount = isEdit ? subscription.edits_used : subscription.generations_used;
    const limit = isEdit ? subscription.edits_limit : subscription.generations_limit;

    if (usedCount >= limit) {
      return new Response(
        JSON.stringify({
          error: "Quota exceeded",
          message: `You've used all your ${usageType}. Please upgrade your plan.`,
          quotaExceeded: true,
        }),
        { status: 429, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Prepare content parts
    const contentParts: any[] = [
      {
        type: "text",
        text: prompt
      }
    ];

    if (imageData) {
      contentParts.push({
        type: "image_url",
        image_url: {
          url: `data:image/png;base64,${imageData}`
        }
      });
    }

    const payload = {
      model: "google/gemini-2.5-flash-image-preview",
      messages: [
        {
          role: "user",
          content: contentParts
        }
      ],
      modalities: ["image", "text"]
    };

    console.log("Calling Lovable AI Gateway...");
    
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limits exceeded, please try again later." }),
          {
            status: 429,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Payment required, please add funds to your Lovable AI workspace." }),
          {
            status: 402,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      return new Response(
        JSON.stringify({ error: "AI gateway error" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const result = await response.json();
    console.log("Received response from AI gateway");
    
    // Extract the generated image
    const imageResult = result.choices?.[0]?.message?.images?.[0]?.image_url?.url;
    
    if (imageResult) {
      // Extract base64 data from data URL
      const base64Data = imageResult.split(',')[1];
      
      // Update usage count
      const updateField = isEdit ? "edits_used" : "generations_used";
      const { error: updateError } = await supabaseClient
        .from("user_subscriptions")
        .update({ [updateField]: usedCount + 1 })
        .eq("user_id", user.id);

      if (updateError) {
        console.error("Error updating usage:", updateError);
      }

      return new Response(
        JSON.stringify({ 
          imageData: base64Data,
          plan: subscription.plan,
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    } else {
      const errorText = result.choices?.[0]?.message?.content || "Image generation failed";
      console.error("No image in response:", errorText);
      return new Response(
        JSON.stringify({ error: errorText }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }
  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
