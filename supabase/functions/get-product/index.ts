import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-adult-verified',
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const productId = url.searchParams.get("id");

    if (!productId) {
      return new Response(
        JSON.stringify({ error: "상품 ID가 필요합니다." }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 성인 인증 상태 확인 (헤더에서)
    const adultVerified = req.headers.get("x-adult-verified") === "true";

    // Supabase 클라이언트 생성
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const supabase = createClient(supabaseUrl, supabaseKey);

    // 상품 조회
    const { data: product, error } = await supabase
      .from("products")
      .select("*")
      .eq("id", productId)
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        return new Response(
          JSON.stringify({ error: "상품을 찾을 수 없습니다." }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      throw error;
    }

    // ⚠️ 핵심 보안 로직: 성인 상품인데 인증되지 않은 경우 데이터 차단
    if (product.is_adult && !adultVerified) {
      console.log('[get-product] 403 차단: 성인 미인증 사용자가 성인 상품 접근 시도', productId);
      return new Response(
        JSON.stringify({
          blocked: true,
          reason: "adult_verification_required",
          message: "성인 인증이 필요한 상품입니다.",
          // 최소한의 정보만 반환 (리다이렉트용)
          product: {
            id: product.id,
            is_adult: true,
            name: null,
            image_url: null,
            description: null,
            price: null,
            sale_price: null,
          },
        }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 정상 응답
    console.log('[get-product] 200 성공:', productId);
    return new Response(
      JSON.stringify({ product, blocked: false }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error("get-product error:", err);
    return new Response(
      JSON.stringify({ error: "서버 오류가 발생했습니다." }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
