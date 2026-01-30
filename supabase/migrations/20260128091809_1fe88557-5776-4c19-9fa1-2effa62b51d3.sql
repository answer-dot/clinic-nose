-- 보안 수정: search_path 설정
CREATE OR REPLACE FUNCTION public.final_fix_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
$$;