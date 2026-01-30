-- reviews 테이블에 points_awarded 컬럼 추가 (지급 여부 추적)
ALTER TABLE public.reviews 
ADD COLUMN IF NOT EXISTS points_awarded INTEGER DEFAULT 0;

-- 관리자가 포인트 지급할 수 있는 RLS 정책 추가
CREATE POLICY "Admins can update reviews" 
ON public.reviews 
FOR UPDATE 
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete reviews" 
ON public.reviews 
FOR DELETE 
USING (has_role(auth.uid(), 'admin'::app_role));