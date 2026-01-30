-- 인기상품 카테고리 관리 테이블
CREATE TABLE public.popular_categories (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  display_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 인기상품 카테고리-상품 매핑 테이블
CREATE TABLE public.popular_category_products (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  category_id UUID NOT NULL REFERENCES public.popular_categories(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(category_id, product_id)
);

-- RLS 활성화
ALTER TABLE public.popular_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.popular_category_products ENABLE ROW LEVEL SECURITY;

-- RLS 정책 - 모두 조회 가능
CREATE POLICY "Popular categories are viewable by everyone"
ON public.popular_categories FOR SELECT
USING (true);

CREATE POLICY "Authenticated users can insert popular categories"
ON public.popular_categories FOR INSERT
WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can update popular categories"
ON public.popular_categories FOR UPDATE
USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can delete popular categories"
ON public.popular_categories FOR DELETE
USING (auth.role() = 'authenticated');

-- 카테고리-상품 매핑 RLS
CREATE POLICY "Popular category products are viewable by everyone"
ON public.popular_category_products FOR SELECT
USING (true);

CREATE POLICY "Authenticated users can insert popular category products"
ON public.popular_category_products FOR INSERT
WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can update popular category products"
ON public.popular_category_products FOR UPDATE
USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can delete popular category products"
ON public.popular_category_products FOR DELETE
USING (auth.role() = 'authenticated');

-- 기본 카테고리 데이터 삽입
INSERT INTO public.popular_categories (name, display_order) VALUES
('전체', 0),
('위스키', 1),
('사케', 2),
('식품', 3),
('음료', 4);