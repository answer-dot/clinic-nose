import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Use service role to bypass RLS
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // Check if this is a request for specific user's coupons
    const url = new URL(req.url);
    const userId = url.searchParams.get("userId");
    const action = url.searchParams.get("action");

    // Action: Get coupons for specific user
    if (action === "getCoupons" && userId) {
      const { data: coupons, error: couponsError } = await supabaseAdmin
        .from("user_coupons")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (couponsError) {
        throw couponsError;
      }

      return new Response(
        JSON.stringify({
          success: true,
          coupons: coupons || [],
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Default action: Get all members with stats

    // Step 1: Fetch all users from auth.users
    const { data: authUsers, error: authError } = await supabaseAdmin.auth.admin.listUsers();

    if (authError) {
      throw authError;
    }

    // Step 2: Fetch existing profiles
    const { data: existingProfiles, error: profilesError } = await supabaseAdmin
      .from("profiles")
      .select("*");

    if (profilesError) {
      throw profilesError;
    }

    const existingUserIds = new Set(existingProfiles?.map(p => p.user_id) || []);

    // Step 3: Find users without profiles and create them
    const usersWithoutProfiles = authUsers.users.filter(
      (user) => !existingUserIds.has(user.id)
    );

    if (usersWithoutProfiles.length > 0) {
      const profilesToCreate = usersWithoutProfiles.map((user) => ({
        user_id: user.id,
        email: user.email,
        name: user.user_metadata?.name || user.user_metadata?.full_name || null,
        phone: user.user_metadata?.phone || user.phone || null,
      }));

      const { error: insertError } = await supabaseAdmin
        .from("profiles")
        .insert(profilesToCreate);

      if (insertError) {
        console.error("Error creating missing profiles:", insertError);
      }
    }

    // Step 4: Fetch all profiles again (with newly created ones)
    const { data: allProfiles, error: allProfilesError } = await supabaseAdmin
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false });

    if (allProfilesError) {
      throw allProfilesError;
    }

    // Step 5: Fetch coupons and orders for stats
    const { data: allCoupons } = await supabaseAdmin
      .from("user_coupons")
      .select("user_id, discount_amount");

    const { data: allOrders } = await supabaseAdmin
      .from("orders")
      .select("user_id, total_amount");

    // Calculate stats per user
    const couponCountMap = new Map<string, number>();
    const orderAmountMap = new Map<string, number>();

    (allCoupons || []).forEach((coupon) => {
      const current = couponCountMap.get(coupon.user_id) || 0;
      couponCountMap.set(coupon.user_id, current + 1);
    });

    (allOrders || []).forEach((order) => {
      const current = orderAmountMap.get(order.user_id) || 0;
      orderAmountMap.set(order.user_id, current + (order.total_amount || 0));
    });

    // Create auth user map for login method detection
    const authUserMap = new Map(authUsers.users.map(u => [u.id, u]));

    // Combine data with stats
    const membersWithStats = (allProfiles || []).map((profile) => {
      const authUser = authUserMap.get(profile.user_id);
      const providers = authUser?.app_metadata?.providers || [];
      const loginMethod = providers.includes('google') ? 'google' : 'email';

      return {
        ...profile,
        couponCount: couponCountMap.get(profile.user_id) || 0,
        totalOrderAmount: orderAmountMap.get(profile.user_id) || 0,
        loginMethod,
      };
    });

    return new Response(
      JSON.stringify({
        success: true,
        members: membersWithStats,
        syncedCount: usersWithoutProfiles.length,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Error fetching members:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});