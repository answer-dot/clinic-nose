-- Add icon_url column to categories for custom category icons
ALTER TABLE public.categories 
ADD COLUMN IF NOT EXISTS icon_url text;

-- Update default categories with descriptive data (without icon URLs initially)
UPDATE public.categories SET description = '가장 인기 있는 베스트셀러' WHERE path = '/category/best' AND description IS NULL;
UPDATE public.categories SET description = '신상품을 가장 먼저 만나보세요' WHERE path = '/category/new' AND description IS NULL;
UPDATE public.categories SET description = '맛있는 일본 식품 모음' WHERE path = '/category/food' AND description IS NULL;
UPDATE public.categories SET description = '다양한 이벤트와 특가 혜택' WHERE path = '/category/event' AND description IS NULL;

-- Delete CREATOR category from categories table
DELETE FROM public.categories WHERE path = '/category/creator';

-- Delete all data from creators table
DELETE FROM public.creators;