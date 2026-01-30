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
    const { currentPin, newPin } = await req.json();

    // Validate admin session
    const adminSession = req.headers.get('x-admin-session');
    if (!adminSession) {
      return new Response(
        JSON.stringify({ success: false, error: '관리자 인증이 필요합니다' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate session expiry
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
        JSON.stringify({ success: false, error: '유효하지 않은 세션입니다' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate PIN format
    if (!newPin || !/^\d{4}$/.test(newPin)) {
      return new Response(
        JSON.stringify({ success: false, error: 'PIN은 4자리 숫자여야 합니다' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create Supabase client with service role for bypassing RLS
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Get current PIN from database
    const { data: pinData, error: pinError } = await supabase
      .from('admin_config')
      .select('value')
      .eq('key', 'admin_pin')
      .single();

    if (pinError || !pinData) {
      console.error('Failed to fetch admin PIN from DB:', pinError);
      return new Response(
        JSON.stringify({ success: false, error: 'PIN 설정을 찾을 수 없습니다' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify current PIN
    if (currentPin !== pinData.value) {
      return new Response(
        JSON.stringify({ success: false, error: '현재 PIN이 일치하지 않습니다' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Update PIN in database
    const { error: updateError } = await supabase
      .from('admin_config')
      .update({ value: newPin, updated_at: new Date().toISOString() })
      .eq('key', 'admin_pin');

    if (updateError) {
      console.error('Failed to update admin PIN:', updateError);
      return new Response(
        JSON.stringify({ success: false, error: 'PIN 변경에 실패했습니다' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Admin PIN changed successfully');

    return new Response(
      JSON.stringify({ success: true, message: 'PIN이 성공적으로 변경되었습니다' }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Change admin PIN error:', error);
    return new Response(
      JSON.stringify({ success: false, error: '요청 처리 중 오류가 발생했습니다' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
