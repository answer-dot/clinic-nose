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

    const { newAdminEmail } = await req.json();

    if (!newAdminEmail) {
      return new Response(
        JSON.stringify({ success: false, error: '새 관리자 이메일이 필요합니다' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 이메일 형식 검증
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newAdminEmail)) {
      return new Response(
        JSON.stringify({ success: false, error: '올바른 이메일 형식이 아닙니다' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`[transfer-admin] Looking for user: ${newAdminEmail}`);

    // 1. 새 관리자 계정이 존재하는지 확인
    const { data: authUsers, error: listError } = await supabase.auth.admin.listUsers();
    
    if (listError) {
      console.error('[transfer-admin] Failed to list users:', listError);
      return new Response(
        JSON.stringify({ success: false, error: '사용자 목록 조회 실패' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const newAdminUser = authUsers.users.find(u => u.email?.toLowerCase() === newAdminEmail.toLowerCase());
    
    if (!newAdminUser) {
      return new Response(
        JSON.stringify({ success: false, error: '해당 이메일로 가입된 회원이 없습니다. 먼저 회원가입을 해주세요.' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`[transfer-admin] Found user: ${newAdminUser.id}`);

    // 2. 새 관리자의 profiles 테이블 업데이트 (is_admin = true)
    const { error: profileUpdateError } = await supabase
      .from('profiles')
      .update({ is_admin: true })
      .eq('user_id', newAdminUser.id);

    if (profileUpdateError) {
      console.error('[transfer-admin] Profile update failed:', profileUpdateError);
      // 프로필이 없으면 생성
      const { error: insertError } = await supabase
        .from('profiles')
        .insert({ 
          user_id: newAdminUser.id, 
          email: newAdminEmail,
          is_admin: true 
        });
      
      if (insertError) {
        console.error('[transfer-admin] Profile insert also failed:', insertError);
      }
    }

    // 3. user_roles 테이블에 admin 역할 부여
    const { error: roleError } = await supabase
      .from('user_roles')
      .upsert({ 
        user_id: newAdminUser.id, 
        role: 'admin' 
      }, { 
        onConflict: 'user_id,role' 
      });

    if (roleError) {
      console.error('[transfer-admin] Role assignment failed:', roleError);
      // 역할 부여 실패해도 계속 진행 (profiles의 is_admin이 메인 플래그)
    }

    console.log(`[transfer-admin] Successfully transferred admin to ${newAdminEmail}`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `${newAdminEmail}님에게 관리자 권한이 부여되었습니다.`,
        newAdminEmail,
        newAdminId: newAdminUser.id
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('[transfer-admin] Error:', error);
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
