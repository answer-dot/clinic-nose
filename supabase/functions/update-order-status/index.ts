import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-admin-session",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify admin session from header
    const adminSession = req.headers.get("x-admin-session");
    
    if (!adminSession) {
      console.error("No admin session provided");
      return new Response(
        JSON.stringify({ error: "관리자 인증이 필요합니다" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Parse and validate admin session
    let sessionData;
    try {
      sessionData = JSON.parse(adminSession);
    } catch {
      console.error("Invalid admin session format");
      return new Response(
        JSON.stringify({ error: "잘못된 세션 형식입니다" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check session expiry
    if (!sessionData.expiry || Date.now() > sessionData.expiry) {
      console.error("Admin session expired");
      return new Response(
        JSON.stringify({ error: "세션이 만료되었습니다" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Parse request body
    const { orderId, status, trackingNumber } = await req.json();

    if (!orderId || !status) {
      return new Response(
        JSON.stringify({ error: "orderId와 status가 필요합니다" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate status value
    const validStatuses = [
      "pending", "paid", "preparing", "overseas_shipping",
      "customs", "domestic_shipping", "delivered", "cancelled"
    ];

    if (!validStatuses.includes(status)) {
      return new Response(
        JSON.stringify({ error: "잘못된 상태 값입니다" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create Supabase client with service role (bypasses RLS)
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Build update data
    const updateData: { status: string; tracking_number?: string; updated_at: string } = {
      status,
      updated_at: new Date().toISOString(),
    };

    if (trackingNumber !== undefined && trackingNumber !== null) {
      updateData.tracking_number = trackingNumber;
    }

    console.log(`Updating order ${orderId} to status: ${status}`);

    // Perform update
    const { data, error } = await supabase
      .from("orders")
      .update(updateData)
      .eq("id", orderId)
      .select()
      .single();

    if (error) {
      console.error("Update error:", error);
      return new Response(
        JSON.stringify({ error: error.message }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Order ${orderId} updated successfully to ${status}`);

    return new Response(
      JSON.stringify({ success: true, data }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Unexpected error:", error);
    return new Response(
      JSON.stringify({ error: "서버 오류가 발생했습니다" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
