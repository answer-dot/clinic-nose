import { useQuery } from "@tanstack/react-query";
import type { Tables } from "@/integrations/supabase/types";

export type Product = Tables<"products">;

interface SecureProductResponse {
  product: Product | null;
  blocked: boolean;
  reason?: string;
  message?: string;
}

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

/**
 * 서버 수준에서 성인 인증을 검증하는 보안 상품 조회 훅
 * 
 * 주요 보안 로직:
 * 1. Edge Function에서 성인 상품 여부 확인
 * 2. 인증되지 않은 사용자에게는 상품 데이터를 전송하지 않음
 * 3. 클라이언트는 blocked 상태를 받아 리다이렉트 처리
 */
export const useSecureProduct = (id: string) => {
  return useQuery<SecureProductResponse>({
    queryKey: ["secure-product", id],
    queryFn: async () => {
      // 클라이언트의 성인 인증 상태 확인
      const adultVerified =
        sessionStorage.getItem("adult_age_verified") === "true" ||
        sessionStorage.getItem("adult_verified") === "true" ||
        sessionStorage.getItem("adult_category_verified") === "true" ||
        sessionStorage.getItem("adult_identity_verified") === "true";

      const response = await fetch(
        `${SUPABASE_URL}/functions/v1/get-product?id=${id}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${ANON_KEY}`,
            "x-adult-verified": adultVerified ? "true" : "false",
          },
        }
      );

      const data = await response.json();

      // 403 응답 = 성인 인증 필요 (차단됨)
      if (response.status === 403) {
        return {
          product: null,
          blocked: true,
          reason: data.reason,
          message: data.message,
        };
      }

      // 404 응답 = 상품 없음
      if (response.status === 404) {
        return {
          product: null,
          blocked: false,
          reason: "not_found",
          message: data.error,
        };
      }

      // 정상 응답
      return {
        product: data.product,
        blocked: false,
      };
    },
    enabled: !!id,
    staleTime: 0,
    refetchOnWindowFocus: true,
    // 에러 발생 시 재시도하지 않음 (403은 의도된 응답)
    retry: false,
  });
};
