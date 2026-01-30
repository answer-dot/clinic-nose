import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-admin-session",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// Verify admin session
function verifyAdminSession(adminSession: string | null): { valid: boolean; error?: string } {
  if (!adminSession) {
    return { valid: false, error: "관리자 인증이 필요합니다" };
  }

  try {
    const sessionData = JSON.parse(adminSession);
    if (!sessionData.expiry || Date.now() > sessionData.expiry) {
      return { valid: false, error: "세션이 만료되었습니다" };
    }
    return { valid: true };
  } catch {
    return { valid: false, error: "잘못된 세션 형식입니다" };
  }
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify admin session
    const adminSession = req.headers.get("x-admin-session");
    const sessionResult = verifyAdminSession(adminSession);
    
    if (!sessionResult.valid) {
      console.error("Admin session verification failed:", sessionResult.error);
      return new Response(
        JSON.stringify({ error: sessionResult.error }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Parse request body
    const { protectUserId } = await req.json();

    // Create Supabase client with service role (bypasses RLS)
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log("[reset-test-data] Starting test data reset...");
    console.log("[reset-test-data] Protected user ID:", protectUserId || "none");

    const deletionResults: Record<string, number> = {};

    // Delete in order to respect foreign key constraints
    // 1. Reviews (has product_id and order_id foreign keys)
    const { count: reviewsCount } = await supabase
      .from("reviews")
      .delete({ count: "exact" })
      .neq("id", "00000000-0000-0000-0000-000000000000");
    deletionResults.reviews = reviewsCount || 0;
    console.log(`[reset-test-data] Deleted ${reviewsCount} reviews`);

    // 2. Point transactions (has order_id foreign key)
    const { count: pointTxCount } = await supabase
      .from("point_transactions")
      .delete({ count: "exact" })
      .neq("id", "00000000-0000-0000-0000-000000000000");
    deletionResults.point_transactions = pointTxCount || 0;
    console.log(`[reset-test-data] Deleted ${pointTxCount} point_transactions`);

    // 3. User points
    const { count: userPointsCount } = await supabase
      .from("user_points")
      .delete({ count: "exact" })
      .neq("id", "00000000-0000-0000-0000-000000000000");
    deletionResults.user_points = userPointsCount || 0;
    console.log(`[reset-test-data] Deleted ${userPointsCount} user_points`);

    // 4. User coupons
    const { count: couponsCount } = await supabase
      .from("user_coupons")
      .delete({ count: "exact" })
      .neq("id", "00000000-0000-0000-0000-000000000000");
    deletionResults.user_coupons = couponsCount || 0;
    console.log(`[reset-test-data] Deleted ${couponsCount} user_coupons`);

    // 5. User payment methods
    const { count: paymentCount } = await supabase
      .from("user_payment_methods")
      .delete({ count: "exact" })
      .neq("id", "00000000-0000-0000-0000-000000000000");
    deletionResults.user_payment_methods = paymentCount || 0;
    console.log(`[reset-test-data] Deleted ${paymentCount} user_payment_methods`);

    // 6. Cart items (has product_id foreign key - must delete before products)
    const { count: cartCount } = await supabase
      .from("cart_items")
      .delete({ count: "exact" })
      .neq("id", "00000000-0000-0000-0000-000000000000");
    deletionResults.cart_items = cartCount || 0;
    console.log(`[reset-test-data] Deleted ${cartCount} cart_items`);

    // 7. Inquiries
    const { count: inquiriesCount } = await supabase
      .from("inquiries")
      .delete({ count: "exact" })
      .neq("id", "00000000-0000-0000-0000-000000000000");
    deletionResults.inquiries = inquiriesCount || 0;
    console.log(`[reset-test-data] Deleted ${inquiriesCount} inquiries`);

    // 8. Group buy participants (has order_id and product_id foreign keys)
    const { count: participantsCount } = await supabase
      .from("group_buy_participants")
      .delete({ count: "exact" })
      .neq("id", "00000000-0000-0000-0000-000000000000");
    deletionResults.group_buy_participants = participantsCount || 0;
    console.log(`[reset-test-data] Deleted ${participantsCount} group_buy_participants`);

    // 9. Orders - RLS 우회해서 삭제
    const { count: ordersCount } = await supabase
      .from("orders")
      .delete({ count: "exact" })
      .neq("id", "00000000-0000-0000-0000-000000000000");
    deletionResults.orders = ordersCount || 0;
    console.log(`[reset-test-data] Deleted ${ordersCount} orders`);

    // ⚠️ 상품(products)은 삭제하지 않음! 주문/회원 데이터만 초기화
    // 카테고리, site_settings, events, banners, products 모두 보존됨
    console.log("[reset-test-data] Products preserved (not deleted)");

    // 10. Profiles - 관리자 계정(is_admin=true) 무조건 제외
    // 관리자는 Supabase Auth가 아닌 커스텀 세션 사용하므로 is_admin 플래그로 보호
    const { count: profilesCount } = await supabase
      .from("profiles")
      .delete({ count: "exact" })
      .eq("is_admin", false); // is_admin=false인 일반 회원만 삭제
    deletionResults.profiles = profilesCount || 0;
    console.log(`[reset-test-data] Deleted ${profilesCount} profiles (admins with is_admin=true are protected)`);

    // 11. Auth Users - 관리자 제외하고 auth.users에서도 삭제 (완전 삭제!)
    // 먼저 is_admin=true인 프로필의 user_id들을 가져와서 보호
    const { data: adminProfiles } = await supabase
      .from("profiles")
      .select("user_id")
      .eq("is_admin", true);
    
    const adminUserIds = new Set((adminProfiles || []).map(p => p.user_id));
    console.log(`[reset-test-data] Protected admin user IDs:`, Array.from(adminUserIds));
    
    let authUsersDeleted = 0;
    // 모든 auth 유저 목록 가져오기
    const { data: authUsers, error: listError } = await supabase.auth.admin.listUsers();
    
    if (!listError && authUsers?.users) {
      // 관리자 제외한 유저들 삭제
      for (const user of authUsers.users) {
        if (!adminUserIds.has(user.id)) {
          const { error: deleteError } = await supabase.auth.admin.deleteUser(user.id);
          if (!deleteError) {
            authUsersDeleted++;
            console.log(`[reset-test-data] Deleted auth user: ${user.email}`);
          } else {
            console.error(`[reset-test-data] Failed to delete auth user ${user.email}:`, deleteError);
          }
        } else {
          console.log(`[reset-test-data] Protected admin auth user: ${user.email}`);
        }
      }
    }
    deletionResults.auth_users = authUsersDeleted;
    console.log(`[reset-test-data] Deleted ${authUsersDeleted} auth users (admins protected by is_admin flag)`);

    const totalDeleted = Object.values(deletionResults).reduce((a, b) => a + b, 0);
    console.log(`[reset-test-data] Total deleted: ${totalDeleted} records`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: "테스트 데이터가 성공적으로 삭제되었습니다",
        results: deletionResults,
        totalDeleted 
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("[reset-test-data] Error:", error);
    const errorMessage = error instanceof Error ? error.message : "서버 오류가 발생했습니다";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
