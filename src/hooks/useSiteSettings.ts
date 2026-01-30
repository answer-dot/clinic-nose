import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import backupData from "@/data/backup.json";

export interface SiteSettings {
  site_name: string;
  site_slogan: string;
  company_name: string;
  ceo_name: string;
  business_number: string;
  ecommerce_number: string;
  address: string;
  privacy_officer: string;
  support_email: string;
  support_phone: string;
  operating_hours: string;
  kakao_channel_url: string;
  guide_payment: string;
  guide_shipping: string;
  guide_return: string;
  guide_customs: string;
  terms_of_service: string;
  privacy_policy: string;
  shipping_guide: string;
  refund_guide: string;
  alcohol_warning: string;
  third_party_consent: string;
}

const defaultSettings: SiteSettings = {
  site_name: "JP직구",
  site_slogan: "일본 정품 해외직구 No.1",
  company_name: "[상호명]",
  ceo_name: "[대표자명]",
  business_number: "000-00-00000",
  ecommerce_number: "제 2024-서울강남-0000호",
  address: "[사업장 주소를 입력하세요]",
  privacy_officer: "[담당자명]",
  support_email: "support@jpjikgu.com",
  support_phone: "1588-0000",
  operating_hours: "평일 10:00 ~ 17:00 (점심 12:00 ~ 13:00) / 주말 및 공휴일 휴무",
  kakao_channel_url: "https://pf.kakao.com/_example",
  guide_payment: "• 상품 가격은 관부가세(세금)가 별도입니다.\n• 150달러 초과 시 관부가세가 부과될 수 있습니다.\n• 신용카드, 체크카드 결제가 가능합니다.",
  guide_shipping: "• 일본 현지 배송 후 국제 배송이 진행됩니다.\n• 평균 배송 기간: 결제 완료 후 영업일 기준 5~10일",
  guide_return: "• 해외 직구 특성상 단순 변심에 의한 교환/반품이 어렵습니다.\n• 오배송 또는 상품 파손 시 수령 후 24시간 이내 문의해주세요.",
  guide_customs: "• 해외 직구 시 개인통관고유부호가 반드시 필요합니다.\n• 관세청 홈페이지(p.customs.go.kr)에서 무료 발급 가능합니다.",
  terms_of_service: "", // 하드코딩 금지 - 동적 템플릿 사용
  privacy_policy: "", // 하드코딩 금지 - 동적 템플릿 사용
  shipping_guide: "",
  refund_guide: "",
  alcohol_warning: "경고: 지나친 음주는 간암이나 뇌졸중을 일으키며, 임신 중 음주는 기형아 출산 위험을 높입니다.\n\n※ 본 제품은 주류로서 만 19세 미만 청소년에게 판매할 수 없습니다.\n※ 부정 불법 거래 방지 및 청소년 보호를 위해 판매자가 신분증을 요구할 수 있습니다.\n※ 과도한 음주는 건강에 해롭습니다.",
  third_party_consent: "",
};

// Get backup settings from JSON file
const getBackupSettings = (): SiteSettings => {
  try {
    return {
      ...defaultSettings,
      ...backupData.site_settings,
    } as SiteSettings;
  } catch (error) {
    console.error("Error loading backup settings:", error);
    return defaultSettings;
  }
};

export const useSiteSettings = () => {
  return useQuery({
    queryKey: ["site-settings"],
    queryFn: async (): Promise<SiteSettings> => {
      try {
        const { data, error } = await supabase
          .from("site_settings")
          .select("key, value");

        if (error) {
          console.error("Error fetching site settings, using backup:", error);
          return getBackupSettings();
        }

        if (!data || data.length === 0) {
          console.warn("No site settings found, using backup");
          return getBackupSettings();
        }

        const settings = { ...defaultSettings };
        (data as { key: string; value: string | null }[]).forEach((item) => {
          if (item.key in settings && item.value) {
            (settings as Record<string, string>)[item.key] = item.value;
          }
        });

        return settings;
      } catch (error) {
        console.error("Failed to connect to Supabase, using backup:", error);
        return getBackupSettings();
      }
    },
    retry: 1,
    staleTime: 0, // 항상 최신 데이터 가져오기
    refetchOnWindowFocus: true,
  });
};

export const useUpdateSiteSettings = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (settings: Partial<SiteSettings>) => {
      const updates = Object.entries(settings).map(([key, value]) => ({
        key,
        value,
      }));

      for (const update of updates) {
        // Try to update first
        const { data: existing } = await supabase
          .from("site_settings")
          .select("id")
          .eq("key", update.key)
          .single();

        if (existing) {
          const { error } = await supabase
            .from("site_settings")
            .update({ value: update.value })
            .eq("key", update.key);

          if (error) throw error;
        } else {
          // Insert if not exists
          const { error } = await supabase
            .from("site_settings")
            .insert({ key: update.key, value: update.value });

          if (error) throw error;
        }
      }

      return settings;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["site-settings"] });
    },
  });
};

// Export backup data for sync functionality
export const getBackupData = () => backupData;
export { defaultSettings };
