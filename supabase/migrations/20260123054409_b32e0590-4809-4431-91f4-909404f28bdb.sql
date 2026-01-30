-- Add missing columns to products table to match old schema
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS brand TEXT;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS sale_price INTEGER;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS discount INTEGER;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS badge TEXT;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS category TEXT;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS reviews INTEGER DEFAULT 0;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS description_images JSONB;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS description_text TEXT;