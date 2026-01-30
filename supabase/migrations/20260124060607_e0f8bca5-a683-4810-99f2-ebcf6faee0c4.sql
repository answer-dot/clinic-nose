-- 1. 먼저 기존 외래 키 제약 조건 삭제
ALTER TABLE public.categories DROP CONSTRAINT IF EXISTS categories_parent_id_fkey;
ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_category_id_fkey;

-- 2. ON DELETE CASCADE로 외래 키 재생성
-- 카테고리 자기 참조 (중분류 -> 대분류): 대분류 삭제 시 중분류도 함께 삭제
ALTER TABLE public.categories 
ADD CONSTRAINT categories_parent_id_fkey 
FOREIGN KEY (parent_id) REFERENCES public.categories(id) ON DELETE CASCADE;

-- 상품 -> 카테고리: 카테고리 삭제 시 상품의 category_id를 NULL로 설정
ALTER TABLE public.products 
ADD CONSTRAINT products_category_id_fkey 
FOREIGN KEY (category_id) REFERENCES public.categories(id) ON DELETE SET NULL;

-- 3. 기존 카테고리 데이터 완전 초기화 (상품의 category_id는 NULL로 유지)
DELETE FROM public.categories;