-- Create site_settings table for storing website configuration
CREATE TABLE public.site_settings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  value TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Site settings are viewable by everyone"
ON public.site_settings
FOR SELECT
USING (true);

CREATE POLICY "Authenticated users can update site settings"
ON public.site_settings
FOR UPDATE
USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can insert site settings"
ON public.site_settings
FOR INSERT
WITH CHECK (auth.role() = 'authenticated');

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_site_settings_updated_at
BEFORE UPDATE ON public.site_settings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default settings
INSERT INTO public.site_settings (key, value) VALUES
  ('company_name', '[상호명]'),
  ('ceo_name', '[대표자명]'),
  ('business_number', '000-00-00000'),
  ('ecommerce_number', '제 2024-서울강남-0000호'),
  ('address', '[사업장 주소를 입력하세요]'),
  ('privacy_officer', '[담당자명]'),
  ('support_email', 'support@jpdirect.kr'),
  ('operating_hours', '평일 10:00 ~ 17:00 (점심 12:00 ~ 13:00) / 주말 및 공휴일 휴무'),
  ('kakao_channel_url', 'https://pf.kakao.com/_example'),
  ('guide_payment', '• 상품 가격은 관부가세(세금)가 별도입니다.\n• 150달러 초과 시 관부가세가 부과될 수 있습니다.\n• 신용카드, 체크카드 결제가 가능합니다.'),
  ('guide_shipping', '• 일본 현지 배송 후 국제 배송이 진행됩니다.\n• 평균 배송 기간: 결제 완료 후 영업일 기준 5~10일'),
  ('guide_return', '• 해외 직구 특성상 단순 변심에 의한 교환/반품이 어렵습니다.\n• 오배송 또는 상품 파손 시 수령 후 24시간 이내 문의해주세요.'),
  ('guide_customs', '• 해외 직구 시 개인통관고유부호가 반드시 필요합니다.\n• 관세청 홈페이지(p.customs.go.kr)에서 무료 발급 가능합니다.');