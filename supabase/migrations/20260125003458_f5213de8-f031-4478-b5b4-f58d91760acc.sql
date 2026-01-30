-- 신규 가입자에게 자동으로 환영 쿠폰을 발급하는 트리거 함수
CREATE OR REPLACE FUNCTION public.issue_welcome_coupon()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  coupon_enabled text;
  coupon_amount_text text;
  coupon_validity_text text;
  coupon_amount integer := 3000;
  coupon_validity integer := 30;
  expires_date timestamp with time zone;
BEGIN
  -- 쿠폰 설정 조회
  SELECT value INTO coupon_enabled FROM site_settings WHERE key = 'welcome_coupon_enabled';
  SELECT value INTO coupon_amount_text FROM site_settings WHERE key = 'welcome_coupon_amount';
  SELECT value INTO coupon_validity_text FROM site_settings WHERE key = 'welcome_coupon_validity_days';
  
  -- 기본값 처리
  IF coupon_enabled IS NULL OR coupon_enabled = 'true' THEN
    -- 금액 파싱
    IF coupon_amount_text IS NOT NULL AND coupon_amount_text != '' THEN
      coupon_amount := coupon_amount_text::integer;
    END IF;
    
    -- 유효기간 파싱
    IF coupon_validity_text IS NOT NULL AND coupon_validity_text != '' THEN
      coupon_validity := coupon_validity_text::integer;
    END IF;
    
    -- 만료일 계산
    expires_date := now() + (coupon_validity || ' days')::interval;
    
    -- 쿠폰 발급 (중복 방지)
    INSERT INTO public.user_coupons (user_id, coupon_type, coupon_name, discount_amount, expires_at)
    VALUES (NEW.id, 'welcome', '신규가입 환영 쿠폰', coupon_amount, expires_date)
    ON CONFLICT DO NOTHING;
  END IF;
  
  RETURN NEW;
END;
$function$;

-- 기존 트리거가 있으면 삭제
DROP TRIGGER IF EXISTS on_auth_user_created_issue_coupon ON auth.users;

-- auth.users 테이블에 트리거 생성
CREATE TRIGGER on_auth_user_created_issue_coupon
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.issue_welcome_coupon();