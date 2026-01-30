-- Add tags column to products table for keyword matching
ALTER TABLE public.products
ADD COLUMN tags text[] DEFAULT NULL;

-- Create index for faster tag searches
CREATE INDEX idx_products_tags ON public.products USING GIN(tags);