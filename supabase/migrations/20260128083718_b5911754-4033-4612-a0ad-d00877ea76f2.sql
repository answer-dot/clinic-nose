-- 1. 혹시 모르니 기존 트리거/함수 싹 지우고 새로 설치
DROP TRIGGER IF EXISTS tr_update_group_buy_count ON public.group_buy_participants;
DROP FUNCTION IF EXISTS public.handle_group_buy_increment();

-- 2. 무조건 +1만 하는 정직한 함수 생성
CREATE OR REPLACE FUNCTION public.handle_group_buy_increment()
RETURNS trigger AS $$
BEGIN
  UPDATE public.products
  SET group_buy_current_participants = COALESCE(group_buy_current_participants, 0) + 1
  WHERE id = NEW.product_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 3. 트리거를 테이블에 다시 꽉 연결!
CREATE TRIGGER tr_update_group_buy_count
AFTER INSERT ON public.group_buy_participants
FOR EACH ROW
EXECUTE FUNCTION public.handle_group_buy_increment();