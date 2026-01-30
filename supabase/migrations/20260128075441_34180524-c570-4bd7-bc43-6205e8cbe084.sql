-- 수량이 아니라 '참여한 사람(Row)' 기준으로 1만 더하게 수정
CREATE OR REPLACE FUNCTION public.update_group_buy_participant_count()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- NEW.quantity 대신 무조건 1만 더한다! (사람 수 기준)
    UPDATE public.products 
    SET group_buy_current_participants = COALESCE(group_buy_current_participants, 0) + 1
    WHERE id = NEW.product_id;
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.status = 'refunded' AND OLD.status = 'paid' THEN
      -- 환불 시 1만 뺀다!
      UPDATE public.products 
      SET group_buy_current_participants = GREATEST(0, COALESCE(group_buy_current_participants, 0) - 1)
      WHERE id = NEW.product_id;
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    -- 삭제 시 1만 뺀다!
    UPDATE public.products 
    SET group_buy_current_participants = GREATEST(0, COALESCE(group_buy_current_participants, 0) - 1)
    WHERE id = OLD.product_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$function$;