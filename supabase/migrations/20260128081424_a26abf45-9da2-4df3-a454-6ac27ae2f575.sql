-- 기존 트리거 삭제 (혹시 있으면)
DROP TRIGGER IF EXISTS update_group_buy_count_trigger ON public.group_buy_participants;

-- 새 트리거 생성 (INSERT, UPDATE, DELETE 모두 처리)
CREATE TRIGGER update_group_buy_count_trigger
AFTER INSERT OR UPDATE OR DELETE ON public.group_buy_participants
FOR EACH ROW
EXECUTE FUNCTION public.update_group_buy_participant_count();