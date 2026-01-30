import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface ShippingSettings {
  base_shipping_fee: number;        // 기본 배송비 (원)
  free_shipping_threshold: number;  // 무료 배송 기준 금액 (원)
  jeju_additional_fee: number;      // 제주/도서산간 추가 배송비 (원)
  shipping_enabled: boolean;        // 배송비 정책 활성화 여부
}

const defaultShippingSettings: ShippingSettings = {
  base_shipping_fee: 10000,
  free_shipping_threshold: 150000,
  jeju_additional_fee: 5000,
  shipping_enabled: true,
};

export const useShippingSettings = () => {
  return useQuery({
    queryKey: ["shipping-settings"],
    queryFn: async (): Promise<ShippingSettings> => {
      try {
        const { data, error } = await supabase
          .from("site_settings")
          .select("key, value")
          .in("key", [
            "base_shipping_fee",
            "free_shipping_threshold",
            "jeju_additional_fee",
            "shipping_enabled",
          ]);

        if (error) {
          console.error("Error fetching shipping settings:", error);
          return defaultShippingSettings;
        }

        if (!data || data.length === 0) {
          return defaultShippingSettings;
        }

        const settings = { ...defaultShippingSettings };
        data.forEach((item) => {
          switch (item.key) {
            case "base_shipping_fee":
              settings.base_shipping_fee = parseInt(item.value || "10000", 10);
              break;
            case "free_shipping_threshold":
              settings.free_shipping_threshold = parseInt(item.value || "150000", 10);
              break;
            case "jeju_additional_fee":
              settings.jeju_additional_fee = parseInt(item.value || "5000", 10);
              break;
            case "shipping_enabled":
              settings.shipping_enabled = item.value === "true";
              break;
          }
        });

        return settings;
      } catch (error) {
        console.error("Failed to fetch shipping settings:", error);
        return defaultShippingSettings;
      }
    },
    staleTime: 1000 * 60 * 5, // 5분
  });
};

export const useUpdateShippingSettings = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (settings: Partial<ShippingSettings>) => {
      const updates = Object.entries(settings).map(([key, value]) => ({
        key,
        value: String(value),
      }));

      for (const update of updates) {
        const { data: existing } = await supabase
          .from("site_settings")
          .select("id")
          .eq("key", update.key)
          .maybeSingle();

        if (existing) {
          const { error } = await supabase
            .from("site_settings")
            .update({ value: update.value })
            .eq("key", update.key);

          if (error) throw error;
        } else {
          const { error } = await supabase
            .from("site_settings")
            .insert({ key: update.key, value: update.value });

          if (error) throw error;
        }
      }

      return settings;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["shipping-settings"] });
    },
  });
};

/**
 * 배송비 계산 유틸리티
 * @param productTotal - 상품 총액
 * @param settings - 배송 설정
 * @param isJejuOrIsland - 제주/도서산간 여부
 * @param productExcludeShipping - 상품이 기본 배송비 정책 제외 여부
 * @param productCustomShippingFee - 상품별 개별 배송비
 */
export const calculateShippingFee = (
  productTotal: number,
  settings: ShippingSettings,
  isJejuOrIsland: boolean = false,
  productExcludeShipping: boolean = false,
  productCustomShippingFee?: number
): number => {
  // 배송비 정책이 비활성화된 경우
  if (!settings.shipping_enabled) {
    return 0;
  }

  // 상품별 개별 배송비가 설정된 경우
  if (productExcludeShipping && productCustomShippingFee !== undefined) {
    return productCustomShippingFee + (isJejuOrIsland ? settings.jeju_additional_fee : 0);
  }

  // 무료 배송 조건 충족
  if (productTotal >= settings.free_shipping_threshold) {
    return isJejuOrIsland ? settings.jeju_additional_fee : 0;
  }

  // 기본 배송비 적용
  return settings.base_shipping_fee + (isJejuOrIsland ? settings.jeju_additional_fee : 0);
};

/**
 * 무료 배송까지 남은 금액 계산
 */
export const getRemainingForFreeShipping = (
  productTotal: number,
  settings: ShippingSettings
): number => {
  if (!settings.shipping_enabled) return 0;
  if (productTotal >= settings.free_shipping_threshold) return 0;
  return settings.free_shipping_threshold - productTotal;
};

export { defaultShippingSettings };
