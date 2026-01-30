
-- =============================================
-- 1. RLS 정책 완전 완화 (모든 테이블에 공개 접근 허용)
-- =============================================

-- Products 테이블
DROP POLICY IF EXISTS "Admins can delete products" ON public.products;
DROP POLICY IF EXISTS "Admins can insert products" ON public.products;
DROP POLICY IF EXISTS "Admins can update products" ON public.products;

CREATE POLICY "Anyone can insert products"
ON public.products FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can update products"
ON public.products FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "Anyone can delete products"
ON public.products FOR DELETE USING (true);

-- Categories 테이블
DROP POLICY IF EXISTS "Admins can delete categories" ON public.categories;
DROP POLICY IF EXISTS "Admins can insert categories" ON public.categories;
DROP POLICY IF EXISTS "Admins can update categories" ON public.categories;

CREATE POLICY "Anyone can insert categories"
ON public.categories FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can update categories"
ON public.categories FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "Anyone can delete categories"
ON public.categories FOR DELETE USING (true);

-- Events 테이블
DROP POLICY IF EXISTS "Admins can delete events" ON public.events;
DROP POLICY IF EXISTS "Admins can insert events" ON public.events;
DROP POLICY IF EXISTS "Admins can update events" ON public.events;

CREATE POLICY "Anyone can insert events"
ON public.events FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can update events"
ON public.events FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "Anyone can delete events"
ON public.events FOR DELETE USING (true);

-- Banners 테이블
DROP POLICY IF EXISTS "Admins can manage banners" ON public.banners;

CREATE POLICY "Anyone can insert banners"
ON public.banners FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can update banners"
ON public.banners FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "Anyone can delete banners"
ON public.banners FOR DELETE USING (true);

-- FAQs 테이블
DROP POLICY IF EXISTS "Admins can manage faqs" ON public.faqs;

CREATE POLICY "Anyone can insert faqs"
ON public.faqs FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can update faqs"
ON public.faqs FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "Anyone can delete faqs"
ON public.faqs FOR DELETE USING (true);

-- Notices 테이블
DROP POLICY IF EXISTS "Admins can manage notices" ON public.notices;

CREATE POLICY "Anyone can insert notices"
ON public.notices FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can update notices"
ON public.notices FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "Anyone can delete notices"
ON public.notices FOR DELETE USING (true);

-- Site Settings 테이블
DROP POLICY IF EXISTS "Admins can manage site settings" ON public.site_settings;

CREATE POLICY "Anyone can insert site_settings"
ON public.site_settings FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can update site_settings"
ON public.site_settings FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "Anyone can delete site_settings"
ON public.site_settings FOR DELETE USING (true);

-- Creators 테이블
DROP POLICY IF EXISTS "Admins can manage creators" ON public.creators;

CREATE POLICY "Anyone can insert creators"
ON public.creators FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can update creators"
ON public.creators FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "Anyone can delete creators"
ON public.creators FOR DELETE USING (true);

-- Popular Categories 테이블
DROP POLICY IF EXISTS "Admins can manage popular categories" ON public.popular_categories;

CREATE POLICY "Anyone can insert popular_categories"
ON public.popular_categories FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can update popular_categories"
ON public.popular_categories FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "Anyone can delete popular_categories"
ON public.popular_categories FOR DELETE USING (true);

-- =============================================
-- 2. Storage 정책 완화
-- =============================================

-- Products 버킷
DROP POLICY IF EXISTS "Admins can manage products storage" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can upload to products" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can update products storage" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can delete from products storage" ON storage.objects;

CREATE POLICY "Public insert products bucket"
ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'products');

CREATE POLICY "Public update products bucket"
ON storage.objects FOR UPDATE USING (bucket_id = 'products') WITH CHECK (bucket_id = 'products');

CREATE POLICY "Public delete products bucket"
ON storage.objects FOR DELETE USING (bucket_id = 'products');

-- Events 버킷
DROP POLICY IF EXISTS "Anyone can upload to events" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can update events storage" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can delete from events storage" ON storage.objects;

CREATE POLICY "Public insert events bucket"
ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'events');

CREATE POLICY "Public update events bucket"
ON storage.objects FOR UPDATE USING (bucket_id = 'events') WITH CHECK (bucket_id = 'events');

CREATE POLICY "Public delete events bucket"
ON storage.objects FOR DELETE USING (bucket_id = 'events');

-- Category-banners 버킷
DROP POLICY IF EXISTS "Anyone can upload to category-banners" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can update category-banners storage" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can delete from category-banners storage" ON storage.objects;

CREATE POLICY "Public insert category-banners bucket"
ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'category-banners');

CREATE POLICY "Public update category-banners bucket"
ON storage.objects FOR UPDATE USING (bucket_id = 'category-banners') WITH CHECK (bucket_id = 'category-banners');

CREATE POLICY "Public delete category-banners bucket"
ON storage.objects FOR DELETE USING (bucket_id = 'category-banners');

-- =============================================
-- 3. Categories 테이블 CASCADE 삭제 설정
-- =============================================

-- 기존 외래 키 제약 조건 삭제 후 CASCADE로 재생성
ALTER TABLE public.categories 
DROP CONSTRAINT IF EXISTS categories_parent_id_fkey;

ALTER TABLE public.categories
ADD CONSTRAINT categories_parent_id_fkey 
FOREIGN KEY (parent_id) 
REFERENCES public.categories(id) 
ON DELETE CASCADE;

-- Products 테이블의 category_id도 SET NULL로 설정 (카테고리 삭제 시 상품은 유지)
ALTER TABLE public.products
DROP CONSTRAINT IF EXISTS products_category_id_fkey;

ALTER TABLE public.products
ADD CONSTRAINT products_category_id_fkey
FOREIGN KEY (category_id)
REFERENCES public.categories(id)
ON DELETE SET NULL;
