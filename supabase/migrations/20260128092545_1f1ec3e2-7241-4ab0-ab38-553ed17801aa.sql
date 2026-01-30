-- 버그 수정: INSERT 시마다 전체 DISTINCT 카운트로 재계산
CREATE OR REPLACE FUNCTION public.final_fix_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_product_id uuid;
BEGIN
  -- INSERT/UPDATE는 NEW, DELETE는 OLD에서 product_id 가져옴
  IF TG_OP = 'DELETE' THEN
    target_product_id := OLD.product_id;
  ELSE
    target_product_id := NEW.product_id;
  END IF;
  
  -- 항상 DISTINCT user_id로 전체 재계산
  UPDATE public.products
  SET group_buy_current_participants = (
    SELECT COUNT(DISTINCT user_id)
    FROM public.group_buy_participants
    WHERE product_id = target_product_id
      AND status = 'paid'
  )
  WHERE id = target_product_id;
  
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  ELSE
    RETURN NEW;
  END IF;
END;
$$;