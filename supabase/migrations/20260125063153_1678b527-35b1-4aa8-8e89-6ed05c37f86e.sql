-- 1. 기존 외래키 제약 삭제
ALTER TABLE public.group_buy_participants 
DROP CONSTRAINT IF EXISTS group_buy_participants_event_id_fkey;

-- 2. event_id 컬럼을 product_id로 이름 변경 (명확성을 위해)
ALTER TABLE public.group_buy_participants 
RENAME COLUMN event_id TO product_id;

-- 3. products 테이블에 대한 새로운 외래키 추가 (선택사항 - 일단 없이 진행)
-- ALTER TABLE public.group_buy_participants 
-- ADD CONSTRAINT group_buy_participants_product_id_fkey 
-- FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE CASCADE;

-- 4. 참여자 카운트 자동 업데이트 트리거 함수 수정 (products 테이블 대상)
CREATE OR REPLACE FUNCTION public.update_group_buy_participant_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.products 
    SET group_buy_current_participants = COALESCE(group_buy_current_participants, 0) + NEW.quantity
    WHERE id = NEW.product_id;
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.status = 'refunded' AND OLD.status = 'paid' THEN
      UPDATE public.products 
      SET group_buy_current_participants = GREATEST(0, COALESCE(group_buy_current_participants, 0) - OLD.quantity)
      WHERE id = NEW.product_id;
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.products 
    SET group_buy_current_participants = GREATEST(0, COALESCE(group_buy_current_participants, 0) - OLD.quantity)
    WHERE id = OLD.product_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$function$;

-- 5. 기존 트리거 삭제 후 재생성
DROP TRIGGER IF EXISTS update_group_buy_count ON public.group_buy_participants;

CREATE TRIGGER update_group_buy_count
AFTER INSERT OR UPDATE OR DELETE ON public.group_buy_participants
FOR EACH ROW
EXECUTE FUNCTION public.update_group_buy_participant_count();