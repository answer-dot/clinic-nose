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

    const { email, password } = await req.json();

    if (!email || !password) {
      return new Response(
        JSON.stringify({ error: "이메일과 비밀번호가 필요합니다" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Password strength validation
    if (password.length < 12) {
      return new Response(
        JSON.stringify({ error: "비밀번호는 최소 12자 이상이어야 합니다" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Check if email already exists
    const { data: existingUsers } = await supabase.auth.admin.listUsers();
    const emailExists = existingUsers?.users?.some(u => u.email === email);
    
    if (emailExists) {
      return new Response(
        JSON.stringify({ error: "이미 존재하는 이메일입니다" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create new admin user
    const { data: newUser, error: createError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        name: "관리자",
        is_admin: true
      }
    });

    if (createError) {
      console.error("Create user error:", createError);
      return new Response(
        JSON.stringify({ error: `계정 생성 실패: ${createError.message}` }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const userId = newUser.user.id;

    // Create profile for new admin
    const { error: profileError } = await supabase
      .from("profiles")
      .upsert({
        user_id: userId,
        email: email,
        name: "관리자",
        is_admin: true
      }, { onConflict: "user_id" });

    if (profileError) {
      console.error("Profile error:", profileError);
    }

    // Grant admin role in user_roles table
    const { error: roleError } = await supabase
      .from("user_roles")
      .upsert({
        user_id: userId,
        role: "admin"
      }, { onConflict: "user_id,role" });

    if (roleError) {
      console.error("Role error:", roleError);
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: "새 관리자 계정이 생성되었습니다",
        user_id: userId,
        email: email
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
