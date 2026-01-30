-- 사입가 필드 추가 (어드민 전용 - 고객에게 노출 금지)
ALTER TABLE public.products
ADD COLUMN cost_price integer DEFAULT NULL;

-- 사입가 필드에 대한 코멘트 추가
COMMENT ON COLUMN public.products.cost_price IS '사입가 (어드민 전용, 고객 노출 금지)';