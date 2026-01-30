-- ============================================
-- 보안 패치: 관리자 전용 테이블 RLS 정책 강화
-- ============================================

-- 1. categories 테이블: 관리자만 수정 가능하도록 변경
DROP POLICY IF EXISTS "Anyone can delete categories" ON public.categories;
DROP POLICY IF EXISTS "Anyone can insert categories" ON public.categories;
DROP POLICY IF EXISTS "Anyone can update categories" ON public.categories;

CREATE POLICY "Admins can insert categories" 
ON public.categories FOR INSERT 
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update categories" 
ON public.categories FOR UPDATE 
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete categories" 
ON public.categories FOR DELETE 
USING (public.has_role(auth.uid(), 'admin'));

-- 2. products 테이블: 관리자만 수정 가능하도록 변경
DROP POLICY IF EXISTS "Anyone can delete products" ON public.products;
DROP POLICY IF EXISTS "Anyone can insert products" ON public.products;
DROP POLICY IF EXISTS "Anyone can update products" ON public.products;

CREATE POLICY "Admins can insert products" 
ON public.products FOR INSERT 
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update products" 
ON public.products FOR UPDATE 
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete products" 
ON public.products FOR DELETE 
USING (public.has_role(auth.uid(), 'admin'));

-- 3. banners 테이블: 관리자만 수정 가능하도록 변경
DROP POLICY IF EXISTS "Anyone can delete banners" ON public.banners;
DROP POLICY IF EXISTS "Anyone can insert banners" ON public.banners;
DROP POLICY IF EXISTS "Anyone can update banners" ON public.banners;

CREATE POLICY "Admins can insert banners" 
ON public.banners FOR INSERT 
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update banners" 
ON public.banners FOR UPDATE 
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete banners" 
ON public.banners FOR DELETE 
USING (public.has_role(auth.uid(), 'admin'));

-- 4. events 테이블: 관리자만 수정 가능하도록 변경
DROP POLICY IF EXISTS "Anyone can delete events" ON public.events;
DROP POLICY IF EXISTS "Anyone can insert events" ON public.events;
DROP POLICY IF EXISTS "Anyone can update events" ON public.events;

CREATE POLICY "Admins can insert events" 
ON public.events FOR INSERT 
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update events" 
ON public.events FOR UPDATE 
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete events" 
ON public.events FOR DELETE 
USING (public.has_role(auth.uid(), 'admin'));

-- 5. notices 테이블: 관리자만 수정 가능하도록 변경
DROP POLICY IF EXISTS "Anyone can delete notices" ON public.notices;
DROP POLICY IF EXISTS "Anyone can insert notices" ON public.notices;
DROP POLICY IF EXISTS "Anyone can update notices" ON public.notices;

CREATE POLICY "Admins can insert notices" 
ON public.notices FOR INSERT 
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update notices" 
ON public.notices FOR UPDATE 
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete notices" 
ON public.notices FOR DELETE 
USING (public.has_role(auth.uid(), 'admin'));

-- 6. faqs 테이블: 관리자만 수정 가능하도록 변경
DROP POLICY IF EXISTS "Anyone can delete faqs" ON public.faqs;
DROP POLICY IF EXISTS "Anyone can insert faqs" ON public.faqs;
DROP POLICY IF EXISTS "Anyone can update faqs" ON public.faqs;

CREATE POLICY "Admins can insert faqs" 
ON public.faqs FOR INSERT 
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update faqs" 
ON public.faqs FOR UPDATE 
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete faqs" 
ON public.faqs FOR DELETE 
USING (public.has_role(auth.uid(), 'admin'));

-- 7. keywords 테이블: 관리자만 수정 가능하도록 변경
DROP POLICY IF EXISTS "Anyone can delete keywords" ON public.keywords;
DROP POLICY IF EXISTS "Anyone can insert keywords" ON public.keywords;
DROP POLICY IF EXISTS "Anyone can update keywords" ON public.keywords;

CREATE POLICY "Admins can insert keywords" 
ON public.keywords FOR INSERT 
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update keywords" 
ON public.keywords FOR UPDATE 
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete keywords" 
ON public.keywords FOR DELETE 
USING (public.has_role(auth.uid(), 'admin'));

-- 8. site_settings 테이블: 관리자만 수정 가능하도록 변경
DROP POLICY IF EXISTS "Anyone can delete site_settings" ON public.site_settings;
DROP POLICY IF EXISTS "Anyone can insert site_settings" ON public.site_settings;
DROP POLICY IF EXISTS "Anyone can update site_settings" ON public.site_settings;

CREATE POLICY "Admins can insert site_settings" 
ON public.site_settings FOR INSERT 
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update site_settings" 
ON public.site_settings FOR UPDATE 
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete site_settings" 
ON public.site_settings FOR DELETE 
USING (public.has_role(auth.uid(), 'admin'));

-- 9. creators 테이블: 관리자만 수정 가능하도록 변경
DROP POLICY IF EXISTS "Anyone can delete creators" ON public.creators;
DROP POLICY IF EXISTS "Anyone can insert creators" ON public.creators;
DROP POLICY IF EXISTS "Anyone can update creators" ON public.creators;

CREATE POLICY "Admins can insert creators" 
ON public.creators FOR INSERT 
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update creators" 
ON public.creators FOR UPDATE 
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete creators" 
ON public.creators FOR DELETE 
USING (public.has_role(auth.uid(), 'admin'));

-- 10. popular_categories 테이블: 관리자만 수정 가능하도록 변경
DROP POLICY IF EXISTS "Anyone can delete popular_categories" ON public.popular_categories;
DROP POLICY IF EXISTS "Anyone can insert popular_categories" ON public.popular_categories;
DROP POLICY IF EXISTS "Anyone can update popular_categories" ON public.popular_categories;

CREATE POLICY "Admins can insert popular_categories" 
ON public.popular_categories FOR INSERT 
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update popular_categories" 
ON public.popular_categories FOR UPDATE 
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete popular_categories" 
ON public.popular_categories FOR DELETE 
USING (public.has_role(auth.uid(), 'admin'));

-- 11. inquiries 테이블: 인증된 사용자만 문의 작성 가능하도록 변경
DROP POLICY IF EXISTS "Anyone can create inquiries" ON public.inquiries;

CREATE POLICY "Authenticated users can create inquiries" 
ON public.inquiries FOR INSERT 
WITH CHECK (auth.uid() IS NOT NULL);

-- 12. user_points 테이블: 관리자 조회 정책 추가
CREATE POLICY "Admins can view all points" 
ON public.user_points FOR SELECT 
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update points" 
ON public.user_points FOR UPDATE 
USING (public.has_role(auth.uid(), 'admin'));