-- Add display_order column to banners table
ALTER TABLE public.banners ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 0;

-- Add display_order column to categories table
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 0;

-- Add display_order column to popular_categories table
ALTER TABLE public.popular_categories ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 0;

-- Add display_order column to events table
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 0;