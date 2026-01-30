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
    const { operation, table, data, id } = await req.json();

    if (!operation || !table) {
      return new Response(
        JSON.stringify({ error: "operation과 table이 필요합니다" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate allowed tables
    const allowedTables = [
      "products", "categories", "banners", "events", "notices",
      "faqs", "keywords", "site_settings", "creators", "popular_categories",
      "orders", "inquiries" // 주문 및 문의 관리
    ];

    if (!allowedTables.includes(table)) {
      return new Response(
        JSON.stringify({ error: "허용되지 않은 테이블입니다" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create Supabase client with service role (bypasses RLS)
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    let result;

    switch (operation) {
      case "select": {
        // SELECT 작업 추가 - 관리자가 테이블 데이터 조회
        const query = supabase.from(table).select("*");
        
        // orders 테이블의 경우 최신순 정렬
        if (table === "orders") {
          const { data: selectData, error } = await query.order("created_at", { ascending: false });
          if (error) throw error;
          result = selectData;
        } else {
          const { data: selectData, error } = await query;
          if (error) throw error;
          result = selectData;
        }
        break;
      }

      case "insert": {
        if (!data) {
          return new Response(
            JSON.stringify({ error: "data가 필요합니다" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        const { data: insertData, error } = await supabase
          .from(table)
          .insert(data)
          .select();
        
        if (error) throw error;
        result = insertData;
        break;
      }

      case "update": {
        if (!id || !data) {
          return new Response(
            JSON.stringify({ error: "id와 data가 필요합니다" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        const { data: updateData, error } = await supabase
          .from(table)
          .update(data)
          .eq("id", id)
          .select();
        
        if (error) throw error;
        result = updateData;
        break;
      }

      case "delete": {
        if (!id) {
          return new Response(
            JSON.stringify({ error: "id가 필요합니다" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        
        // Handle array of IDs for bulk delete
        const ids = Array.isArray(id) ? id : [id];
        const { error } = await supabase
          .from(table)
          .delete()
          .in("id", ids);
        
        if (error) throw error;
        result = { deleted: ids.length };
        break;
      }

      case "upsert": {
        if (!data) {
          return new Response(
            JSON.stringify({ error: "data가 필요합니다" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        const { data: upsertData, error } = await supabase
          .from(table)
          .upsert(data)
          .select();
        
        if (error) throw error;
        result = upsertData;
        break;
      }

      default:
        return new Response(
          JSON.stringify({ error: "지원하지 않는 operation입니다" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
    }

    console.log(`Admin operation: ${operation} on ${table} completed successfully`);

    return new Response(
      JSON.stringify({ success: true, data: result }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Admin operation error:", error);
    const errorMessage = error instanceof Error ? error.message : "서버 오류가 발생했습니다";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
