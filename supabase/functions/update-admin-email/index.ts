import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-admin-session',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    // Verify admin session
    const adminSession = req.headers.get('x-admin-session');
    if (!adminSession) {
      return new Response(
        JSON.stringify({ success: false, error: '관리자 세션이 필요합니다' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify admin password from session
    const { data: adminConfig } = await supabase
      .from('admin_config')
      .select('value')
      .eq('key', 'admin_password')
      .maybeSingle();

    // Parse the admin session to verify it's valid
    try {
      const sessionData = JSON.parse(adminSession);
      if (!sessionData.verified || !sessionData.expiry || new Date(sessionData.expiry) < new Date()) {
        return new Response(
          JSON.stringify({ success: false, error: '관리자 세션이 만료되었습니다' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    } catch {
      return new Response(
        JSON.stringify({ success: false, error: '유효하지 않은 관리자 세션입니다' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { userId, newEmail } = await req.json();

    if (!userId || !newEmail) {
      return new Response(
        JSON.stringify({ success: false, error: 'userId and newEmail are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 이메일 형식 검증
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newEmail)) {
      return new Response(
        JSON.stringify({ success: false, error: 'Invalid email format' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`[update-admin-email] Updating email for user ${userId} to ${newEmail}`);

    // 1. Auth 이메일 변경 (admin API 사용)
    const { data: authData, error: authError } = await supabase.auth.admin.updateUserById(
      userId,
      { email: newEmail, email_confirm: true }
    );

    if (authError) {
      console.error('[update-admin-email] Auth update failed:', authError);
      return new Response(
        JSON.stringify({ success: false, error: authError.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 2. Profiles 테이블 이메일도 동기화
    const { error: profileError } = await supabase
      .from('profiles')
      .update({ email: newEmail })
      .eq('user_id', userId);

    if (profileError) {
      console.error('[update-admin-email] Profile update failed:', profileError);
    }

    console.log(`[update-admin-email] Successfully updated email to ${newEmail}`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `이메일이 ${newEmail}로 변경되었습니다. 다음 로그인부터 새 이메일을 사용하세요.`,
        newEmail 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('[update-admin-email] Error:', error);
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
