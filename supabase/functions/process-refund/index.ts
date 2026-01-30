import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, admin_session",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Admin 세션 검증
    const adminSession = req.headers.get("admin_session");
    const adminPassword = Deno.env.get("ADMIN_PASSWORD");
    
    if (!adminSession || adminSession !== adminPassword) {
      return new Response(
        JSON.stringify({ error: "Unauthorized: Invalid admin session" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { participantId, status } = await req.json();

    if (!participantId || !status) {
      return new Response(
        JSON.stringify({ error: "Missing required fields: participantId, status" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Service Role 클라이언트 생성 (RLS 우회)
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // 참여자 상태 업데이트
    const { data, error } = await supabase
      .from("group_buy_participants")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", participantId)
      .select();

    if (error) {
      console.error("[process-refund] Update error:", error);
      return new Response(
        JSON.stringify({ error: error.message }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("[process-refund] Successfully updated participant:", participantId, "to status:", status);

    return new Response(
      JSON.stringify({ success: true, data: data?.[0] || null }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : "Unknown error";
    console.error("[process-refund] Error:", errorMessage);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
