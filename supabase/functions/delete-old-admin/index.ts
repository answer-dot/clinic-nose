import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-admin-session",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const adminSession = req.headers.get("x-admin-session");
    if (!adminSession) {
      return new Response(
        JSON.stringify({ error: "관리자 인증이 필요합니다" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate admin session
    let sessionData;
    try {
      sessionData = JSON.parse(adminSession);
      if (!sessionData.expiry || Date.now() >= sessionData.expiry) {
        throw new Error("세션 만료");
      }
    } catch {
      return new Response(
        JSON.stringify({ error: "유효하지 않은 관리자 세션입니다" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { oldEmail, newAdminEmail } = await req.json();

    if (!oldEmail || !newAdminEmail) {
      return new Response(
        JSON.stringify({ error: "기존 이메일과 새 관리자 이메일이 필요합니다" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Verify new admin exists and has admin role
    const { data: newAdminProfile } = await supabase
      .from("profiles")
      .select("user_id, is_admin")
      .eq("email", newAdminEmail)
      .eq("is_admin", true)
      .maybeSingle();

    if (!newAdminProfile) {
      return new Response(
        JSON.stringify({ error: "새 관리자 계정이 확인되지 않습니다. 먼저 새 계정으로 로그인해주세요." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Find old admin user
    const { data: allUsers } = await supabase.auth.admin.listUsers();
    const oldAdminUser = allUsers?.users?.find(u => u.email === oldEmail);

    if (!oldAdminUser) {
      return new Response(
        JSON.stringify({ error: "기존 관리자 계정을 찾을 수 없습니다" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Delete old admin from user_roles
    await supabase
      .from("user_roles")
      .delete()
      .eq("user_id", oldAdminUser.id);

    // Delete old admin profile
    await supabase
      .from("profiles")
      .delete()
      .eq("user_id", oldAdminUser.id);

    // Delete old admin from Auth
    const { error: deleteError } = await supabase.auth.admin.deleteUser(oldAdminUser.id);

    if (deleteError) {
      console.error("Delete user error:", deleteError);
      return new Response(
        JSON.stringify({ error: `계정 삭제 실패: ${deleteError.message}` }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `기존 관리자 계정(${oldEmail})이 완전히 삭제되었습니다`,
        deleted_email: oldEmail
      }),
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
