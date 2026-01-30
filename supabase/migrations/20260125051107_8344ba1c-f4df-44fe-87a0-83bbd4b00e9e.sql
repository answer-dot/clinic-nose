-- 1. 공동구매 참여자 테이블 생성
CREATE TABLE public.group_buy_participants (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'paid', -- 'paid', 'refunded', 'cancelled'
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(event_id, order_id)
);

-- 2. events 테이블에 현재 참여자 수 컬럼 추가
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS current_participants INTEGER DEFAULT 0;

-- 3. RLS 활성화
ALTER TABLE public.group_buy_participants ENABLE ROW LEVEL SECURITY;

-- 4. RLS 정책
CREATE POLICY "Users can view all participants" 
ON public.group_buy_participants FOR SELECT 
USING (true);

CREATE POLICY "Users can insert own participation" 
ON public.group_buy_participants FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can update participants" 
ON public.group_buy_participants FOR UPDATE 
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete participants" 
ON public.group_buy_participants FOR DELETE 
USING (has_role(auth.uid(), 'admin'::app_role));

-- 5. 참여자 수 자동 업데이트 트리거 함수
CREATE OR REPLACE FUNCTION public.update_group_buy_participant_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.events 
    SET current_participants = current_participants + NEW.quantity
    WHERE id = NEW.event_id;
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.status = 'refunded' AND OLD.status = 'paid' THEN
      UPDATE public.events 
      SET current_participants = GREATEST(0, current_participants - OLD.quantity)
      WHERE id = NEW.event_id;
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.events 
    SET current_participants = GREATEST(0, current_participants - OLD.quantity)
    WHERE id = OLD.event_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 6. 트리거 생성
CREATE TRIGGER on_group_buy_participant_change
AFTER INSERT OR UPDATE OR DELETE ON public.group_buy_participants
FOR EACH ROW EXECUTE FUNCTION public.update_group_buy_participant_count();

-- 7. updated_at 트리거
CREATE TRIGGER update_group_buy_participants_updated_at
BEFORE UPDATE ON public.group_buy_participants
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();