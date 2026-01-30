-- admin_config 테이블에 PIN 기본값 추가 (이미 존재하면 무시)
INSERT INTO public.admin_config (key, value)
VALUES ('admin_pin', '0000')
ON CONFLICT (key) DO NOTHING;