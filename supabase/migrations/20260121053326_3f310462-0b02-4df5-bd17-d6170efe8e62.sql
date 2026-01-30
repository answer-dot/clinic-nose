-- ============================================
-- 🔧 안전한 스키마 업데이트 (데이터 유지)
-- ============================================

-- 1. UNIQUE 제약조건 추가 (누락된 경우만)
-- keywords.name UNIQUE (increment_keyword_hit 함수의 ON CONFLICT에 필요)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'keywords_name_key' AND conrelid = 'public.keywords'::regclass
  ) THEN
    ALTER TABLE public.keywords ADD CONSTRAINT keywords_name_key UNIQUE (name);
  END IF;
END $$;

-- site_settings.key UNIQUE
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'site_settings_key_key' AND conrelid = 'public.site_settings'::regclass
  ) THEN
    ALTER TABLE public.site_settings ADD CONSTRAINT site_settings_key_key UNIQUE (key);
  END IF;
END $$;

-- 2. Categories RLS 정책 업데이트 (authenticated → anyone)
DROP POLICY IF EXISTS "Authenticated users can insert categories" ON public.categories;
DROP POLICY IF EXISTS "Authenticated users can update categories" ON public.categories;
DROP POLICY IF EXISTS "Authenticated users can delete categories" ON public.categories;

CREATE POLICY "Anyone can insert categories" 
ON public.categories FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can update categories" 
ON public.categories FOR UPDATE USING (true);

CREATE POLICY "Anyone can delete categories" 
ON public.categories FOR DELETE USING (true);

-- 3. Site_settings RLS 정책 업데이트
DROP POLICY IF EXISTS "Authenticated users can insert site settings" ON public.site_settings;
DROP POLICY IF EXISTS "Authenticated users can update site settings" ON public.site_settings;

CREATE POLICY "Anyone can insert site settings" 
ON public.site_settings FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can update site settings" 
ON public.site_settings FOR UPDATE USING (true);

-- 4. 스토리지 정책 추가 (존재하지 않는 경우만)
DO $$ 
BEGIN
  -- Banner policies
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Banner images are publicly accessible' AND tablename = 'objects') THEN
    CREATE POLICY "Banner images are publicly accessible" ON storage.objects FOR SELECT USING (bucket_id = 'banners');
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Anyone can upload banner images' AND tablename = 'objects') THEN
    CREATE POLICY "Anyone can upload banner images" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'banners');
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Anyone can update banner images' AND tablename = 'objects') THEN
    CREATE POLICY "Anyone can update banner images" ON storage.objects FOR UPDATE USING (bucket_id = 'banners');
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Anyone can delete banner images' AND tablename = 'objects') THEN
    CREATE POLICY "Anyone can delete banner images" ON storage.objects FOR DELETE USING (bucket_id = 'banners');
  END IF;
  
  -- Product image policies
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Product images are publicly accessible' AND tablename = 'objects') THEN
    CREATE POLICY "Product images are publicly accessible" ON storage.objects FOR SELECT USING (bucket_id = 'product-images');
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Anyone can upload product images' AND tablename = 'objects') THEN
    CREATE POLICY "Anyone can upload product images" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'product-images');
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Anyone can update product images' AND tablename = 'objects') THEN
    CREATE POLICY "Anyone can update product images" ON storage.objects FOR UPDATE USING (bucket_id = 'product-images');
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Anyone can delete product images' AND tablename = 'objects') THEN
    CREATE POLICY "Anyone can delete product images" ON storage.objects FOR DELETE USING (bucket_id = 'product-images');
  END IF;
END $$;