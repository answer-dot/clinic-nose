import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert } from "@/integrations/supabase/types";
import { adminInsert, adminUpdate, adminDelete, isAdminSessionValid } from "./useAdminOperations";

export type Product = Tables<"products">;
export type ProductInsert = TablesInsert<"products">;

// Combined type for DB products
export type CombinedProduct = Product;

export const useProducts = () => {
  return useQuery<CombinedProduct[]>({
    queryKey: ["products"],
    queryFn: async () => {
      try {
        // 1. 먼저 활성화된 카테고리 목록 조회
        const { data: activeCategories } = await supabase
          .from("categories")
          .select("id")
          .eq("is_active", true);
        
        const activeCategoryIds = activeCategories?.map(c => c.id) || [];

        // 2. 상품 조회
        const { data, error } = await supabase
          .from("products")
          .select("*")
          .order("created_at", { ascending: false });

        if (error) {
          console.warn("DB 연결 실패:", error.message);
          return [];
        }
        
        // 3. 비활성 카테고리에 속한 상품 필터링 (미분류 상품은 표시)
        const filteredProducts = (data || []).filter(product => {
          // 카테고리가 없는 상품(미분류)은 표시
          if (!product.category_id) return true;
          // 활성화된 카테고리에 속한 상품만 표시
          return activeCategoryIds.includes(product.category_id);
        });
        
        return filteredProducts;
      } catch (err) {
        console.warn("DB 연결 실패:", err);
        return [];
      }
    },
    staleTime: 0, // 항상 최신 데이터 사용
    refetchOnWindowFocus: true,
  });
};

// 공동구매 상품만 조회
export const useGroupBuyProducts = () => {
  return useQuery<CombinedProduct[]>({
    queryKey: ["products", "group-buy"],
    queryFn: async () => {
      try {
        // 1. 먼저 활성화된 카테고리 목록 조회
        const { data: activeCategories } = await supabase
          .from("categories")
          .select("id")
          .eq("is_active", true);
        
        const activeCategoryIds = activeCategories?.map(c => c.id) || [];

        const { data, error } = await supabase
          .from("products")
          .select("*")
          .eq("is_group_buy", true)
          .eq("is_active", true)
          .order("created_at", { ascending: false });

        if (error) {
          console.warn("공동구매 상품 조회 실패:", error.message);
          return [];
        }
        
        // 비활성 카테고리에 속한 상품 필터링
        const filteredProducts = (data || []).filter(product => {
          if (!product.category_id) return true;
          return activeCategoryIds.includes(product.category_id);
        });
        
        return filteredProducts;
      } catch (err) {
        console.warn("공동구매 상품 조회 실패:", err);
        return [];
      }
    },
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
};

export const useProduct = (id: string) => {
  return useQuery<CombinedProduct | null>({
    queryKey: ["product", id],
    queryFn: async () => {
      try {
        const { data, error } = await supabase
          .from("products")
          .select("*")
          .eq("id", id)
          .single();

        if (error) {
          if (error.code === "PGRST116") return null;
          throw error;
        }
        return data;
      } catch (err) {
        console.warn("상품 조회 실패:", err);
        return null;
      }
    },
    enabled: !!id,
    staleTime: 0, // 항상 최신 데이터 사용
    refetchOnWindowFocus: true,
  });
};

export const useCreateProduct = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: Omit<ProductInsert, "id" | "created_at" | "updated_at">) => {
      // Admin session이 있으면 Edge Function 사용 (RLS 우회)
      if (isAdminSessionValid()) {
        const result = await adminInsert<Product[]>("products", input as Record<string, unknown>);
        return Array.isArray(result) ? result[0] : result;
      }
      
      // 일반 사용자는 직접 Supabase 호출 (RLS 적용)
      const { data, error } = await supabase
        .from("products")
        .insert(input)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      // 전체 목록과 개별 상품 캐시 모두 즉시 무효화
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["products", "group-buy"] });
      queryClient.invalidateQueries({ queryKey: ["group_buy_products_with_participants"] });
      // 태그 변경 시 인기 키워드 캐시도 갱신 (기존 태그 SEO 반영)
      queryClient.invalidateQueries({ queryKey: ["keywords", "with-products"] });
      queryClient.invalidateQueries({ queryKey: ["products", "all-tags"] });
      if (data?.id) {
        queryClient.invalidateQueries({ queryKey: ["product", data.id] });
      }
    },
  });
};

export const useUpdateProduct = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...input }: Partial<Product> & { id: string; cost_price?: number | null }) => {
      // Admin session이 있으면 Edge Function 사용 (RLS 우회)
      if (isAdminSessionValid()) {
        const result = await adminUpdate<Product[]>("products", id, input as Record<string, unknown>);
        return Array.isArray(result) ? result[0] : result;
      }
      
      // 일반 사용자는 직접 Supabase 호출 (RLS 적용)
      const { data, error } = await supabase
        .from("products")
        .update(input as any)
        .eq("id", id)
        .select();

      if (error) throw error;
      if (!data || data.length === 0) throw new Error("상품을 찾을 수 없습니다.");
      return data[0];
    },
    onSuccess: (data) => {
      // 전체 목록과 개별 상품 캐시 모두 즉시 무효화
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["products", "group-buy"] });
      queryClient.invalidateQueries({ queryKey: ["group_buy_products_with_participants"] });
      // 태그 변경 시 인기 키워드 캐시도 갱신 (기존 태그 SEO 반영)
      queryClient.invalidateQueries({ queryKey: ["keywords", "with-products"] });
      queryClient.invalidateQueries({ queryKey: ["products", "all-tags"] });
      if (data?.id) {
        queryClient.invalidateQueries({ queryKey: ["product", data.id] });
      }
    },
  });
};

export const useDeleteProduct = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      // Admin session이 있으면 Edge Function 사용 (RLS 우회)
      if (isAdminSessionValid()) {
        await adminDelete("products", id);
        return id;
      }
      
      // 일반 사용자는 직접 Supabase 호출 (RLS 적용)
      const { error } = await supabase
        .from("products")
        .delete()
        .eq("id", id);

      if (error) throw error;
      return id;
    },
    // 낙관적 업데이트: 삭제 버튼 클릭 즉시 UI에서 제거
    onMutate: async (id: string) => {
      // 진행 중인 refetch 취소
      await queryClient.cancelQueries({ queryKey: ["products"] });
      await queryClient.cancelQueries({ queryKey: ["products", "group-buy"] });
      
      // 이전 상태 스냅샷
      const previousProducts = queryClient.getQueryData<CombinedProduct[]>(["products"]);
      const previousGroupBuy = queryClient.getQueryData<CombinedProduct[]>(["products", "group-buy"]);
      
      // 낙관적으로 캐시에서 제거
      if (previousProducts) {
        queryClient.setQueryData<CombinedProduct[]>(
          ["products"],
          previousProducts.filter((p) => p.id !== id)
        );
      }
      
      if (previousGroupBuy) {
        queryClient.setQueryData<CombinedProduct[]>(
          ["products", "group-buy"],
          previousGroupBuy.filter((p) => p.id !== id)
        );
      }
      
      return { previousProducts, previousGroupBuy };
    },
    // 에러 시 롤백
    onError: (err, id, context) => {
      if (context?.previousProducts) {
        queryClient.setQueryData(["products"], context.previousProducts);
      }
      if (context?.previousGroupBuy) {
        queryClient.setQueryData(["products", "group-buy"], context.previousGroupBuy);
      }
      console.error("[상품 삭제] 롤백:", err);
    },
    // 성공 시 관련 캐시 모두 무효화
    onSuccess: (id) => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["products", "group-buy"] });
      queryClient.invalidateQueries({ queryKey: ["group_buy_products_with_participants"] });
      // 태그 관련 캐시도 갱신 (기존 태그 SEO 반영)
      queryClient.invalidateQueries({ queryKey: ["keywords", "with-products"] });
      queryClient.invalidateQueries({ queryKey: ["products", "all-tags"] });
      queryClient.invalidateQueries({ queryKey: ["product", id] });
    },
  });
};

export const uploadProductImage = async (file: File): Promise<string> => {
  const fileExt = file.name.split(".").pop();
  const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;

  const { error: uploadError } = await supabase.storage
    .from("products")
    .upload(fileName, file);

  if (uploadError) throw uploadError;

  const { data } = supabase.storage
    .from("products")
    .getPublicUrl(fileName);

  return data.publicUrl;
};
