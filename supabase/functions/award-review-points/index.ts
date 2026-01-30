import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-admin-session",
};

interface AwardPointsRequest {
  review_id: string;
  has_image: boolean;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify admin session
    const adminSession = req.headers.get("x-admin-session");
    if (!adminSession) {
      return new Response(
        JSON.stringify({ error: "관리자 인증이 필요합니다" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let sessionData;
    try {
      sessionData = JSON.parse(adminSession);
    } catch {
      return new Response(
        JSON.stringify({ error: "잘못된 세션 형식입니다" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check expiry
    if (!sessionData.expiry || Date.now() > sessionData.expiry) {
      return new Response(
        JSON.stringify({ error: "세션이 만료되었습니다" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Verify password from admin_config
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { data: adminConfig } = await supabase
      .from("admin_config")
      .select("value")
      .eq("key", "admin_password")
      .maybeSingle();

    const adminPassword = adminConfig?.value || Deno.env.get("ADMIN_PASSWORD") || "admin1234";
    if (sessionData.token !== adminPassword) {
      return new Response(
        JSON.stringify({ error: "관리자 인증 실패" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Parse request body
    const { review_id, has_image }: AwardPointsRequest = await req.json();

    if (!review_id) {
      return new Response(
        JSON.stringify({ error: "review_id가 필요합니다" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get the review to check if points already awarded
    const { data: review, error: reviewError } = await supabase
      .from("reviews")
      .select("id, user_id, points_awarded, images")
      .eq("id", review_id)
      .single();

    if (reviewError || !review) {
      return new Response(
        JSON.stringify({ error: "후기를 찾을 수 없습니다" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (review.points_awarded && review.points_awarded > 0) {
      return new Response(
        JSON.stringify({ error: "이미 포인트가 지급된 후기입니다", alreadyAwarded: true }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Determine if this is a photo review
    const isPhotoReview = has_image ?? (review.images && review.images.length > 0);

    // Get point settings
    const { data: settingsData } = await supabase
      .from("site_settings")
      .select("key, value")
      .in("key", ["review_text_points", "review_photo_points"]);

    let textPoints = 500;
    let photoPoints = 1500;

    settingsData?.forEach((item) => {
      if (item.key === "review_text_points" && item.value) {
        textPoints = parseInt(item.value, 10) || 500;
      }
      if (item.key === "review_photo_points" && item.value) {
        photoPoints = parseInt(item.value, 10) || 1500;
      }
    });

    const pointsToAward = isPhotoReview ? photoPoints : textPoints;

    // Update review with points_awarded
    const { error: updateReviewError } = await supabase
      .from("reviews")
      .update({ points_awarded: pointsToAward })
      .eq("id", review_id);

    if (updateReviewError) {
      throw new Error(`후기 업데이트 실패: ${updateReviewError.message}`);
    }

    // Insert or update user points
    const { data: existingPoints } = await supabase
      .from("user_points")
      .select("id, balance")
      .eq("user_id", review.user_id)
      .maybeSingle();

    if (existingPoints) {
      const { error: updatePointsError } = await supabase
        .from("user_points")
        .update({ 
          balance: existingPoints.balance + pointsToAward,
          updated_at: new Date().toISOString()
        })
        .eq("user_id", review.user_id);

      if (updatePointsError) {
        throw new Error(`포인트 업데이트 실패: ${updatePointsError.message}`);
      }
    } else {
      const { error: insertPointsError } = await supabase
        .from("user_points")
        .insert({
          user_id: review.user_id,
          balance: pointsToAward
        });

      if (insertPointsError) {
        throw new Error(`포인트 생성 실패: ${insertPointsError.message}`);
      }
    }

    // Record transaction
    const { error: transactionError } = await supabase
      .from("point_transactions")
      .insert({
        user_id: review.user_id,
        amount: pointsToAward,
        type: isPhotoReview ? "photo_review" : "text_review",
        description: isPhotoReview ? "포토 후기 적립금 지급" : "텍스트 후기 적립금 지급"
      });

    if (transactionError) {
      console.error("Transaction record error:", transactionError);
      // Don't fail the whole operation for this
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        pointsAwarded: pointsToAward,
        message: `${pointsToAward.toLocaleString()}원 적립금이 지급되었습니다`
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Award review points error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "서버 오류" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});