-- 1. Fix categories parent_id foreign key with ON DELETE CASCADE
ALTER TABLE public.categories
DROP CONSTRAINT IF EXISTS categories_parent_id_fkey;

ALTER TABLE public.categories
ADD CONSTRAINT categories_parent_id_fkey 
FOREIGN KEY (parent_id) 
REFERENCES public.categories(id) 
ON DELETE CASCADE;

-- 2. Fix products category_id foreign key with ON DELETE SET NULL
ALTER TABLE public.products
DROP CONSTRAINT IF EXISTS products_category_id_fkey;

ALTER TABLE public.products
ADD CONSTRAINT products_category_id_fkey 
FOREIGN KEY (category_id) 
REFERENCES public.categories(id) 
ON DELETE SET NULL;