-- 모든 기존 트리거 완전 삭제
DROP TRIGGER IF EXISTS final_count_trigger ON public.group_buy_participants;
DROP TRIGGER IF EXISTS on_group_buy_participant_change ON public.group_buy_participants;
DROP TRIGGER IF EXISTS tr_final_fix_count ON public.group_buy_participants;
DROP TRIGGER IF EXISTS update_group_buy_count_trigger ON public.group_buy_participants;

-- 멍청한 +1 함수도 삭제
DROP FUNCTION IF EXISTS public.update_group_buy_participant_count();
DROP FUNCTION IF EXISTS public.handle_group_buy_increment();

-- 정확한 DISTINCT 계산 함수만 유지하고 새 트리거 생성
CREATE TRIGGER single_correct_count_trigger
AFTER INSERT OR UPDATE OR DELETE ON public.group_buy_participants
FOR EACH ROW
EXECUTE FUNCTION public.final_fix_count();