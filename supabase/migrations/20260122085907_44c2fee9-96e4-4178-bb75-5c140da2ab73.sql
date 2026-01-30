-- Add parent_id column for hierarchical categories
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS parent_id uuid REFERENCES public.categories(id) ON DELETE CASCADE;

-- Create index for faster hierarchical queries
CREATE INDEX IF NOT EXISTS idx_categories_parent_id ON public.categories(parent_id);

-- Insert parent categories (대분류) using upsert logic
INSERT INTO public.categories (name, path, description, display_order, is_active, parent_id)
SELECT '음식', '/category/food', '일본 직수입 먹거리', 10, true, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.categories WHERE path = '/category/food');

INSERT INTO public.categories (name, path, description, display_order, is_active, parent_id)
SELECT '화장품', '/category/cosmetics', '일본 뷰티 & 스킨케어', 20, true, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.categories WHERE path = '/category/cosmetics');

INSERT INTO public.categories (name, path, description, display_order, is_active, parent_id)
SELECT '의류', '/category/clothing', '일본 패션 & 의류', 30, true, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.categories WHERE path = '/category/clothing');

INSERT INTO public.categories (name, path, description, display_order, is_active, parent_id)
SELECT '성인', '/category/adult', '성인 전용 상품', 40, true, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.categories WHERE path = '/category/adult');

-- Get the food category id and update existing subcategories
DO $$
DECLARE
  food_id uuid;
BEGIN
  SELECT id INTO food_id FROM public.categories WHERE path = '/category/food' LIMIT 1;
  
  -- Update existing food-related categories to be children of '음식'
  IF food_id IS NOT NULL THEN
    UPDATE public.categories 
    SET parent_id = food_id
    WHERE path IN ('/category/snack', '/category/drink', '/category/appetizer', '/category/candy', '/category/liquor-snack')
    AND id != food_id;
  END IF;
END $$;