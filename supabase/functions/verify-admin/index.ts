import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email, password } = await req.json();

    // Create Supabase client with service role for bypassing RLS
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Get admin email from database
    const { data: emailData, error: emailError } = await supabase
      .from('admin_config')
      .select('value')
      .eq('key', 'admin_email')
      .single();

    if (emailError || !emailData) {
      console.error('Failed to fetch admin email from DB:', emailError);
      return new Response(
        JSON.stringify({ success: false, error: 'Admin email not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get admin password from database
    const { data: passwordData, error: passwordError } = await supabase
      .from('admin_config')
      .select('value')
      .eq('key', 'admin_password')
      .single();

    if (passwordError || !passwordData) {
      console.error('Failed to fetch admin password from DB:', passwordError);
      return new Response(
        JSON.stringify({ success: false, error: 'Admin password not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const adminEmail = emailData.value;
    const adminPassword = passwordData.value;

    // Validate both email AND password
    const isEmailValid = email === adminEmail;
    const isPasswordValid = password === adminPassword;
    const isValid = isEmailValid && isPasswordValid;

    if (!isValid) {
      // Log failed attempt for security monitoring
      console.log(`Failed admin login attempt - Email match: ${isEmailValid}, Password match: ${isPasswordValid}`);
    }

    return new Response(
      JSON.stringify({ success: isValid }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Verify admin error:', error);
    return new Response(
      JSON.stringify({ success: false, error: 'Invalid request' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
