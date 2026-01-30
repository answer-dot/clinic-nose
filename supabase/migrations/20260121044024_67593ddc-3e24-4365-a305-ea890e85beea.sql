-- Add description_images and description_text columns to products table
ALTER TABLE public.products 
ADD COLUMN IF NOT EXISTS description_images text[] DEFAULT NULL,
ADD COLUMN IF NOT EXISTS description_text text DEFAULT NULL;