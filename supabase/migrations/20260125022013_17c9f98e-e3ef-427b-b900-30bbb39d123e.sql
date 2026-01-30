-- Add is_adult column to profiles table for adult verification status
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS is_adult boolean NOT NULL DEFAULT false;

-- Add comment for documentation
COMMENT ON COLUMN public.profiles.is_adult IS '성인 인증 완료 여부 (관리자만 수정 가능, 결제와 무관)';