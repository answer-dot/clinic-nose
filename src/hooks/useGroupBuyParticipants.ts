import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface GroupBuyParticipant {
  id: string;
  product_id: string;
  user_id: string;
  order_id: string | null;
  quantity: number;
  status: string;
  created_at: string;
  updated_at: string;
}

// 공동구매 참여 기록 조회 (product_id 기반)
export const useGroupBuyParticipants = (productId?: string) => {
  return useQuery({
    queryKey: ["group_buy_participants", productId],
    queryFn: async () => {
      let query = supabase
        .from("group_buy_participants")
        .select("*")
        .order("created_at", { ascending: false });

      if (productId) {
        query = query.eq("product_id", productId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as GroupBuyParticipant[];
    },
    enabled: !!productId || productId === undefined,
  });
};

// 특정 상품의 참여자 수 조회
export const useGroupBuyParticipantCount = (productId: string) => {
  return useQuery({
    queryKey: ["group_buy_participant_count", productId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("group_buy_participants")
        .select("quantity")
        .eq("product_id", productId)
        .eq("status", "paid");

      if (error) throw error;
      return data?.reduce((sum, p) => sum + p.quantity, 0) || 0;
    },
    enabled: !!productId,
  });
};

// 공동구매 참여 등록 - 중복 참여 방지 + 캐시 무효화
export const useCreateGroupBuyParticipation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      productId,
      orderId,
      quantity,
      refundBankName,
      refundAccountNumber,
      refundAccountHolder,
    }: {
      productId: string;
      orderId: string;
      quantity: number;
      refundBankName?: string;
      refundAccountNumber?: string;
      refundAccountHolder?: string;
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("로그인이 필요합니다.");

      // 중복 참여 체크: 같은 유저가 같은 상품에 이미 참여했는지 확인
      const { data: existingParticipation } = await supabase
        .from("group_buy_participants")
        .select("id")
        .eq("product_id", productId)
        .eq("user_id", user.id)
        .eq("status", "paid")
        .maybeSingle();

      if (existingParticipation) {
        throw new Error("이미 이 공동구매에 참여하셨습니다.");
      }

      const { data, error } = await supabase
        .from("group_buy_participants")
        .insert({
          product_id: productId,
          user_id: user.id,
          order_id: orderId,
          quantity,
          status: "paid",
          refund_bank_name: refundBankName || null,
          refund_account_number: refundAccountNumber || null,
          refund_account_holder: refundAccountHolder || null,
        })
        .select();

      if (error) throw error;
      return data?.[0];
    },
    onSuccess: (_, variables) => {
      // 관련 모든 캐시 즉시 무효화
      queryClient.invalidateQueries({ queryKey: ["group_buy_participants"] });
      queryClient.invalidateQueries({ queryKey: ["group_buy_participant_count", variables.productId] });
      queryClient.invalidateQueries({ queryKey: ["group_buy_products_with_participants"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["products", "group-buy"] });
    },
  });
};

// 참여 상태 업데이트 (환불 등) - Edge Function 사용으로 RLS 우회
export const useUpdateGroupBuyParticipation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      participantId,
      status,
    }: {
      participantId: string;
      status: "paid" | "refunded" | "cancelled";
    }) => {
      // Edge Function 호출 (Service Role로 RLS 우회)
      const adminSessionStr = localStorage.getItem("admin_session");
      let adminToken = "";
      if (adminSessionStr) {
        try {
          const sessionData = JSON.parse(adminSessionStr);
          adminToken = sessionData.token || "";
        } catch {
          adminToken = "";
        }
      }
      
      const response = await supabase.functions.invoke("process-refund", {
        body: { participantId, status },
        headers: {
          admin_session: adminToken,
        },
      });

      if (response.error) {
        throw new Error(response.error.message || "환불 처리 실패");
      }

      if (response.data?.error) {
        throw new Error(response.data.error);
      }

      return response.data?.data;
    },
    // 낙관적 업데이트: 환불 버튼 클릭 즉시 UI 반영
    onMutate: async ({ participantId, status }) => {
      // 쿼리 취소
      await queryClient.cancelQueries({ queryKey: ["group_buy_products_with_participants"] });
      
      const previousData = queryClient.getQueryData<any[]>(["group_buy_products_with_participants"]);
      
      if (previousData) {
        queryClient.setQueryData<any[]>(
          ["group_buy_products_with_participants"],
          previousData.map((product) => {
            const targetParticipant = product.participants?.find((p: any) => p.id === participantId);
            if (!targetParticipant) return product;
            
            const quantityChange = targetParticipant.quantity || 0;
            const newPaidCount = status === "refunded" 
              ? Math.max(0, product.paidCount - quantityChange)
              : product.paidCount;
            const newRefundedCount = status === "refunded"
              ? product.refundedCount + quantityChange
              : product.refundedCount;

            return {
              ...product,
              participants: product.participants?.map((p: any) =>
                p.id === participantId ? { ...p, status } : p
              ) || [],
              paidCount: newPaidCount,
              refundedCount: newRefundedCount,
            };
          })
        );
      }
      
      return { previousData };
    },
    onError: (err, variables, context) => {
      // 에러 시 롤백
      if (context?.previousData) {
        queryClient.setQueryData(["group_buy_products_with_participants"], context.previousData);
      }
      console.error("[환불 처리] 롤백:", err);
    },
    onSuccess: async () => {
      // 성공 시 모든 관련 캐시 무효화 + 즉시 refetch 강제
      await queryClient.invalidateQueries({ queryKey: ["group_buy_participants"] });
      await queryClient.invalidateQueries({ queryKey: ["group_buy_products_with_participants"] });
      await queryClient.invalidateQueries({ queryKey: ["products"] });
      
      // 즉시 데이터 refetch 강제
      await queryClient.refetchQueries({ queryKey: ["group_buy_products_with_participants"], type: "active" });
    },
  });
};

// 전체 공동구매 상품 + 참여 현황 조회 (어드민용) - products 테이블 기반
export const useGroupBuyProductsWithParticipants = () => {
  return useQuery({
    queryKey: ["group_buy_products_with_participants"],
    queryFn: async () => {
      // 공동구매 상품만 조회 (is_active 필터 제거 - 삭제된 상품 포함하지 않음)
      const { data: products, error: productsError } = await supabase
        .from("products")
        .select("*")
        .eq("is_group_buy", true)
        .order("created_at", { ascending: false });

      if (productsError) throw productsError;

      // 전체 참여자 조회 - 존재하는 상품에 대해서만
      const productIds = products?.map((p) => p.id) || [];
      
      if (productIds.length === 0) return [];
      
      const { data: participants, error: participantsError } = await supabase
        .from("group_buy_participants")
        .select("*")
        .in("product_id", productIds);

      if (participantsError) throw participantsError;

      // 상품별 참여자 매핑
      return products?.map((product) => {
        const productParticipants = participants?.filter(
          (p) => p.product_id === product.id
        ) || [];
        const paidParticipants = productParticipants.filter(
          (p) => p.status === "paid"
        );
        const refundedParticipants = productParticipants.filter(
          (p) => p.status === "refunded"
        );

        const isExpired = product.group_buy_end_date 
          ? new Date(product.group_buy_end_date) < new Date() 
          : false;
        
        const paidCount = paidParticipants.reduce((sum, p) => sum + p.quantity, 0);
        const targetQuantity = product.group_buy_target || 0;

        return {
          ...product,
          participants: productParticipants,
          paidCount,
          refundedCount: refundedParticipants.reduce((sum, p) => sum + p.quantity, 0),
          isExpired,
          isTargetMet: paidCount >= targetQuantity,
          targetQuantity,
        };
      }) || [];
    },
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
};

// 레거시 호환용 - events 테이블 기반 (더 이상 사용하지 않음)
export const useGroupBuyEventsWithParticipants = () => {
  return useQuery({
    queryKey: ["group_buy_events_with_participants"],
    queryFn: async () => {
      // 빈 배열 반환 - 더 이상 events 테이블 사용하지 않음
      return [];
    },
    staleTime: 0,
  });
};
