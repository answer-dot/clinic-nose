import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Keyword } from "./useKeywords";

/**
 * Fetch keywords that have at least one matching product
 * Products match if:
 * 1. The keyword is in the product's tags array (정확히 일치)
 * 2. The keyword is in the product's tags array (부분 일치)
 * 3. The keyword is in the product name
 * 4. The keyword is in the product brand
 * 
 * 기존 상품 태그도 모두 자동 반영됨
 */
export const useTopKeywordsWithProducts = (limit: number = 10) => {
  return useQuery({
    queryKey: ["keywords", "with-products", limit],
    queryFn: async () => {
      // 1. Fetch all active keywords
      const { data: keywords, error: keywordsError } = await supabase
        .from("keywords")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });

      if (keywordsError) throw keywordsError;
      if (!keywords || keywords.length === 0) return [];

      // 2. Fetch all active products with their tags, name, and brand
      const { data: products, error: productsError } = await supabase
        .from("products")
        .select("id, name, brand, tags")
        .eq("is_active", true);

      if (productsError) throw productsError;

      // 3. Filter keywords that have at least one matching product
      const keywordsWithProducts = keywords.filter((keyword) => {
        const keywordLower = (keyword.name || keyword.keyword).toLowerCase().trim();
        
        return products?.some((product) => {
          // Check tags array - 정확히 일치
          const exactTagMatch = product.tags?.some(
            (tag: string) => tag.toLowerCase().trim() === keywordLower
          );
          
          // Check tags array - 부분 일치 (태그에 키워드 포함)
          const partialTagMatch = product.tags?.some(
            (tag: string) => tag.toLowerCase().includes(keywordLower) || keywordLower.includes(tag.toLowerCase())
          );
          
          // Check name - 부분 일치
          const nameMatch = product.name?.toLowerCase().includes(keywordLower);
          
          // Check brand - 부분 일치
          const brandMatch = product.brand?.toLowerCase().includes(keywordLower);
          
          return exactTagMatch || partialTagMatch || nameMatch || brandMatch;
        });
      });

      return keywordsWithProducts.slice(0, limit) as Keyword[];
    },
    staleTime: 0, // 항상 최신 데이터 사용 (기존 태그도 즉시 반영)
    refetchOnWindowFocus: true,
  });
};

/**
 * 특정 태그에 해당하는 상품 수를 반환
 * SEO 및 인기 키워드 표시에 활용
 */
export const useProductCountByTag = (tag: string) => {
  return useQuery({
    queryKey: ["products", "count-by-tag", tag],
    queryFn: async () => {
      if (!tag) return 0;
      
      const tagLower = tag.toLowerCase().trim();
      
      const { data: products, error } = await supabase
        .from("products")
        .select("id, name, brand, tags")
        .eq("is_active", true);

      if (error) throw error;
      
      // 태그, 이름, 브랜드에서 매칭되는 상품 수
      const matchedProducts = products?.filter((product) => {
        const exactTagMatch = product.tags?.some(
          (t: string) => t.toLowerCase().trim() === tagLower
        );
        const partialTagMatch = product.tags?.some(
          (t: string) => t.toLowerCase().includes(tagLower) || tagLower.includes(t.toLowerCase())
        );
        const nameMatch = product.name?.toLowerCase().includes(tagLower);
        const brandMatch = product.brand?.toLowerCase().includes(tagLower);
        
        return exactTagMatch || partialTagMatch || nameMatch || brandMatch;
      });
      
      return matchedProducts?.length || 0;
    },
    enabled: !!tag,
    staleTime: 0,
  });
};

/**
 * 모든 상품에서 사용된 고유 태그 목록 반환
 * 관리자 태그 자동완성에 활용
 */
export const useAllProductTags = () => {
  return useQuery({
    queryKey: ["products", "all-tags"],
    queryFn: async () => {
      const { data: products, error } = await supabase
        .from("products")
        .select("tags")
        .eq("is_active", true);

      if (error) throw error;
      
      // 모든 태그를 하나의 배열로 합치고 중복 제거
      const allTags = new Set<string>();
      products?.forEach((product) => {
        product.tags?.forEach((tag: string) => {
          if (tag && tag.trim()) {
            allTags.add(tag.trim());
          }
        });
      });
      
      return Array.from(allTags).sort();
    },
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
};
