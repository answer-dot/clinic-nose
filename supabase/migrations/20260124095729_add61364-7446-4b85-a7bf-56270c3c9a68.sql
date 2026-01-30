-- Add tags column to reviews table for quick selection tags
ALTER TABLE public.reviews 
ADD COLUMN IF NOT EXISTS tags text[] DEFAULT '{}';

-- Add comment for documentation
COMMENT ON COLUMN public.reviews.tags IS 'Quick selection tags like 배송만족, 재구매의사, 포장완벽, 가성비최고, 유통기한넉넉';