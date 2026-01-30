import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-admin-session',
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify admin session
    const adminSession = req.headers.get('x-admin-session');
    if (!adminSession) {
      return new Response(
        JSON.stringify({ success: false, error: '관리자 인증이 필요합니다' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    try {
      const sessionData = JSON.parse(adminSession);
      if (!sessionData.expiry || Date.now() >= sessionData.expiry) {
        return new Response(
          JSON.stringify({ success: false, error: '세션이 만료되었습니다. 다시 로그인해주세요.' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    } catch {
      return new Response(
        JSON.stringify({ success: false, error: '잘못된 세션입니다' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { currentPassword, newPassword } = await req.json();

    // Validate inputs
    if (!currentPassword || !newPassword) {
      return new Response(
        JSON.stringify({ success: false, error: '현재 비밀번호와 새 비밀번호를 모두 입력해주세요' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (newPassword.length < 4) {
      return new Response(
        JSON.stringify({ success: false, error: '새 비밀번호는 최소 4자 이상이어야 합니다' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create Supabase client with service role for bypassing RLS
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Get current admin password from database
    const { data: configData, error: fetchError } = await supabase
      .from('admin_config')
      .select('value')
      .eq('key', 'admin_password')
      .single();

    if (fetchError || !configData) {
      console.error('Failed to fetch admin password:', fetchError);
      return new Response(
        JSON.stringify({ success: false, error: '관리자 비밀번호가 설정되지 않았습니다' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const adminPassword = configData.value;

    // Verify current password
    if (currentPassword !== adminPassword) {
      return new Response(
        JSON.stringify({ success: false, error: '현재 비밀번호가 일치하지 않습니다' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if new password is same as current
    if (newPassword === currentPassword) {
      return new Response(
        JSON.stringify({ success: false, error: '새 비밀번호가 현재 비밀번호와 동일합니다' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Update password in database
    const { error: updateError } = await supabase
      .from('admin_config')
      .update({ 
        value: newPassword,
        updated_at: new Date().toISOString()
      })
      .eq('key', 'admin_password');

    if (updateError) {
      console.error('Failed to update admin password:', updateError);
      return new Response(
        JSON.stringify({ success: false, error: '비밀번호 업데이트에 실패했습니다' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Admin password updated successfully');

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: '비밀번호가 성공적으로 변경되었습니다. 다음 로그인부터 새 비밀번호를 사용하세요.'
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Password change error:', error);
    return new Response(
      JSON.stringify({ success: false, error: '비밀번호 변경 중 오류가 발생했습니다' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
