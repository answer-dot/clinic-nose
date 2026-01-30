
-- 트리거 생성: group_buy_participants 테이블에 INSERT/UPDATE/DELETE 시 자동으로 인원수 업데이트
CREATE TRIGGER update_group_buy_count_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.group_buy_participants
  FOR EACH ROW
  EXECUTE FUNCTION public.update_group_buy_participant_count();
