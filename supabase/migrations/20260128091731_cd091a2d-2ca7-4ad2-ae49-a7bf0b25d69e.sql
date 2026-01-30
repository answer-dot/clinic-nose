-- 1. 지저분한 기존 트리거 싹 다 삭제
DROP TRIGGER IF EXISTS tr_update_group_buy_count ON public.group_buy_participants;
DROP TRIGGER IF EXISTS update_group_buy_participant_count ON public.group_buy_participants;

-- 2. 모든 데이터 0으로 강제 초기화 (깨끗하게 다시 시작!)
UPDATE public.products SET group_buy_current_participants = 0;
TRUNCATE TABLE public.group_buy_participants RESTART IDENTITY CASCADE;

-- 3. 가장 단순하고 정직한 '중복 제거' 트리거 하나만 생성
CREATE OR REPLACE FUNCTION public.final_fix_count()
RETURNS trigger AS $$
BEGIN
  UPDATE public.products
  SET group_buy_current_participants = (
    SELECT count(DISTINCT user_id)
    FROM public.group_buy_participants
    WHERE product_id = COALESCE(NEW.product_id, OLD.product_id)
  )
  WHERE id = COALESCE(NEW.product_id, OLD.product_id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tr_final_fix_count
AFTER INSERT OR DELETE OR UPDATE ON public.group_buy_participants
FOR EACH ROW EXECUTE FUNCTION public.final_fix_count();