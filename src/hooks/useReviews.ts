import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface Review {
  id: string;
  product_id: string | null;
  order_id: string | null;
  user_id: string;
  rating: number;
  content: string | null;
  images: string[] | null;
  tags: string[] | null;
  is_active: boolean | null;
  created_at: string;
  updated_at: string;
  // 프로필에서 가져온 작성자 이름
  author_name?: string | null;
}

export interface CreateReviewInput {
  product_id: string;
  order_id: string;
  rating: number;
  content?: string;
  images?: string[];
  tags?: string[];
}

// Quick tag options for reviews
export const REVIEW_QUICK_TAGS = [
  { id: "delivery", label: "배송 만족", icon: "🚚" },
  { id: "repurchase", label: "재구매 의사", icon: "🔄" },
  { id: "packaging", label: "포장 완벽", icon: "📦" },
  { id: "value", label: "가성비 최고", icon: "💰" },
  { id: "expiry", label: "유통기한 넉넉", icon: "📅" },
];

// Fetch reviews for a product
export const useProductReviews = (productId: string) => {
  return useQuery({
    queryKey: ["reviews", productId],
    queryFn: async (): Promise<Review[]> => {
      // reviews 조회 후 별도로 profiles에서 이름 가져오기
      const { data: reviewsData, error: reviewsError } = await supabase
        .from("reviews")
        .select("*")
        .eq("product_id", productId)
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (reviewsError) throw reviewsError;
      
      if (!reviewsData || reviewsData.length === 0) {
        return [];
      }
      
      // 고유한 user_id 목록 추출
      const userIds = [...new Set(reviewsData.map(r => r.user_id))];
      
      // profiles 테이블에서 이름 가져오기
      const { data: profilesData } = await supabase
        .from("profiles")
        .select("user_id, name")
        .in("user_id", userIds);
      
      // user_id -> name 매핑 생성
      const nameMap = new Map<string, string>();
      profilesData?.forEach(p => {
        if (p.name) {
          nameMap.set(p.user_id, p.name);
        }
      });
      
      // 리뷰에 작성자 이름 추가
      const reviewsWithAuthor = reviewsData.map(review => ({
        ...review,
        author_name: nameMap.get(review.user_id) || null,
      }));
      
      return reviewsWithAuthor as Review[];
    },
    enabled: !!productId,
  });
};

// Check if user has purchased the product and can write a review
export const useCanWriteReview = (productId: string) => {
  return useQuery({
    queryKey: ["can-write-review", productId],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return { canWrite: false, reason: "login", eligibleOrders: [] };

      // 모든 상태의 주문을 먼저 조회 (배송 중 여부 체크용)
      const { data: allOrders, error: allError } = await supabase
        .from("orders")
        .select("id, order_number, created_at, status, payment_status")
        .eq("user_id", user.id)
        .eq("product_id", productId)
        .order("created_at", { ascending: false });

      if (allError) throw allError;

      // 주문 자체가 없으면 "no_purchase"
      if (!allOrders || allOrders.length === 0) {
        return { canWrite: false, reason: "no_purchase", eligibleOrders: [] };
      }

      // 리뷰 가능 상태 주문만 필터 (오직 delivered, completed만 - 배송 완료 상태)
      const deliveredOrders = allOrders.filter(o => 
        ["delivered", "completed"].includes(o.status)
      );

      // 아직 배송 완료 전인 주문만 있는 경우
      if (deliveredOrders.length === 0) {
        return { canWrite: false, reason: "not_delivered", eligibleOrders: [] };
      }

      // Check if user already wrote a review for any of these orders
      const orderIds = deliveredOrders.map(o => o.id);
      const { data: existingReviews } = await supabase
        .from("reviews")
        .select("order_id")
        .eq("user_id", user.id)
        .eq("product_id", productId)
        .in("order_id", orderIds);

      const reviewedOrderIds = new Set(existingReviews?.map(r => r.order_id) || []);
      const eligibleOrders = deliveredOrders.filter(o => !reviewedOrderIds.has(o.id));

      if (eligibleOrders.length === 0) {
        return { canWrite: false, reason: "already_reviewed", eligibleOrders: [] };
      }

      return { canWrite: true, reason: null, eligibleOrders };
    },
    enabled: !!productId,
  });
};

// Create a new review
export const useCreateReview = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateReviewInput) => {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("로그인이 필요합니다.");

      // Verify the order belongs to the user and is for the product
      const { data: order, error: orderError } = await supabase
        .from("orders")
        .select("id, user_id, product_id, status")
        .eq("id", input.order_id)
        .single();

      if (orderError || !order) {
        throw new Error("유효하지 않은 주문입니다.");
      }

      if (order.user_id !== user.id) {
        throw new Error("본인의 주문에만 리뷰를 작성할 수 있습니다.");
      }

      if (order.product_id !== input.product_id) {
        throw new Error("해당 상품의 주문이 아닙니다.");
      }

      // 🚨 핵심: 배송 완료 상태인지 반드시 확인
      const allowedStatuses = ["delivered", "completed"];
      if (!allowedStatuses.includes(order.status)) {
        throw new Error("배송 완료 후에 정성스러운 후기를 남겨주세요!");
      }

      // Check if already reviewed this order
      const { data: existingReview } = await supabase
        .from("reviews")
        .select("id")
        .eq("order_id", input.order_id)
        .eq("user_id", user.id)
        .single();

      if (existingReview) {
        throw new Error("이미 해당 주문에 대한 리뷰를 작성하셨습니다.");
      }

      // Insert review
      const { data: review, error: reviewError } = await supabase
        .from("reviews")
        .insert({
          product_id: input.product_id,
          order_id: input.order_id,
          user_id: user.id,
          rating: input.rating,
          content: input.content || null,
          images: input.images || null,
          tags: input.tags || null,
        })
        .select()
        .single();

      if (reviewError) throw reviewError;

      return { review, pointsAwarded: 0 };
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["reviews", variables.product_id] });
      queryClient.invalidateQueries({ queryKey: ["can-write-review", variables.product_id] });
      queryClient.invalidateQueries({ queryKey: ["user-points"] });
      
      toast.success("후기가 작성되었습니다!");
    },
    onError: (error: Error) => {
      toast.error("후기 작성 실패: " + error.message);
    },
  });
};

// Fetch user's total points
export const useUserPoints = () => {
  return useQuery({
    queryKey: ["user-points"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      const { data, error } = await supabase
        .from("user_points")
        .select("balance")
        .eq("user_id", user.id)
        .single();

      if (error && error.code !== "PGRST116") {
        throw error;
      }

      return data?.balance || 0;
    },
  });
};

// Fetch point settings
export const usePointSettings = () => {
  return useQuery({
    queryKey: ["point-settings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("site_settings")
        .select("key, value")
        .in("key", ["review_text_points", "review_photo_points"]);

      if (error) {
        console.error("Error fetching point settings:", error);
        return { textPoints: 500, photoPoints: 1500 };
      }

      const settings = {
        textPoints: 500,
        photoPoints: 1500,
      };

      data?.forEach((item) => {
        if (item.key === "review_text_points" && item.value) {
          settings.textPoints = parseInt(item.value, 10) || 500;
        }
        if (item.key === "review_photo_points" && item.value) {
          settings.photoPoints = parseInt(item.value, 10) || 1500;
        }
      });

      return settings;
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};
