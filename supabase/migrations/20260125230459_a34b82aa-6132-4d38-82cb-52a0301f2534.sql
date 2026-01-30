-- Drop existing foreign key constraint
ALTER TABLE public.reviews 
DROP CONSTRAINT IF EXISTS reviews_product_id_fkey;

-- Re-add with ON DELETE CASCADE
ALTER TABLE public.reviews 
ADD CONSTRAINT reviews_product_id_fkey 
FOREIGN KEY (product_id) 
REFERENCES public.products(id) 
ON DELETE CASCADE;

-- Also ensure order_id has CASCADE for consistency
ALTER TABLE public.reviews 
DROP CONSTRAINT IF EXISTS reviews_order_id_fkey;

ALTER TABLE public.reviews 
ADD CONSTRAINT reviews_order_id_fkey 
FOREIGN KEY (order_id) 
REFERENCES public.orders(id) 
ON DELETE SET NULL;