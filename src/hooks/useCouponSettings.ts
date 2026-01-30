import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface CouponSettings {
  welcome_coupon_enabled: boolean;
  welcome_coupon_amount: number;
  welcome_coupon_message: string;
  welcome_coupon_validity_days: number;
}

const defaultCouponSettings: CouponSettings = {
  welcome_coupon_enabled: true,
  welcome_coupon_amount: 3000,
  welcome_coupon_message: "회원가입 시 {amount}원 쿠폰 바로 증정!",
  welcome_coupon_validity_days: 30,
};

export const useCouponSettings = () => {
  return useQuery({
    queryKey: ["coupon-settings"],
    queryFn: async (): Promise<CouponSettings> => {
      try {
        const { data, error } = await supabase
          .from("site_settings")
          .select("key, value")
          .in("key", [
            "welcome_coupon_enabled",
            "welcome_coupon_amount", 
            "welcome_coupon_message",
            "welcome_coupon_validity_days"
          ]);

        if (error) {
          console.error("Error fetching coupon settings:", error);
          return defaultCouponSettings;
        }

        if (!data || data.length === 0) {
          return defaultCouponSettings;
        }

        const settings = { ...defaultCouponSettings };
        
        data.forEach((item) => {
          switch (item.key) {
            case "welcome_coupon_enabled":
              settings.welcome_coupon_enabled = item.value === "true";
              break;
            case "welcome_coupon_amount":
              settings.welcome_coupon_amount = parseInt(item.value || "3000", 10);
              break;
            case "welcome_coupon_message":
              settings.welcome_coupon_message = item.value || defaultCouponSettings.welcome_coupon_message;
              break;
            case "welcome_coupon_validity_days":
              settings.welcome_coupon_validity_days = parseInt(item.value || "30", 10);
              break;
          }
        });

        return settings;
      } catch (error) {
        console.error("Failed to fetch coupon settings:", error);
        return defaultCouponSettings;
      }
    },
    staleTime: 0, // 항상 최신 데이터 가져오기
    refetchOnWindowFocus: true,
  });
};

// 배너 메시지 생성 헬퍼 함수
export const formatCouponMessage = (message: string, amount: number): string => {
  return message.replace('{amount}', amount.toLocaleString());
};
