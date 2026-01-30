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
    const { pin } = await req.json();

    // Validate PIN format
    if (!pin || !/^\d{4}$/.test(pin)) {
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

    // Get PIN from database
    const { data: pinData, error: pinError } = await supabase
      .from('admin_config')
      .select('value')
      .eq('key', 'admin_pin')
      .maybeSingle();

    if (pinError) {
      console.error('Failed to fetch admin PIN from DB:', pinError);
      return new Response(
        JSON.stringify({ success: false, error: 'PIN 조회에 실패했습니다' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Default PIN is "0000" if not set
    const storedPin = pinData?.value || "0000";

    // Verify PIN
    if (pin === storedPin) {
      console.log('PIN verified successfully');
      return new Response(
        JSON.stringify({ success: true }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    } else {
      console.log('PIN verification failed - incorrect PIN');
      return new Response(
        JSON.stringify({ success: false, error: 'PIN이 올바르지 않습니다' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
  } catch (error) {
    console.error('Verify PIN error:', error);
    return new Response(
      JSON.stringify({ success: false, error: '요청 처리 중 오류가 발생했습니다' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
