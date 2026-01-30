-- 기존 멍청한 트리거들 전부 삭제
DROP TRIGGER IF EXISTS update_group_buy_count ON public.group_buy_participants;
DROP TRIGGER IF EXISTS trigger_update_group_buy_count ON public.group_buy_participants;
DROP TRIGGER IF EXISTS group_buy_increment_trigger ON public.group_buy_participants;
DROP TRIGGER IF EXISTS final_count_trigger ON public.group_buy_participants;

-- 새 트리거 생성: INSERT/UPDATE/DELETE 모두에서 DISTINCT user_id로 재계산
CREATE TRIGGER final_count_trigger
AFTER INSERT OR UPDATE OR DELETE ON public.group_buy_participants
FOR EACH ROW
EXECUTE FUNCTION public.final_fix_count();