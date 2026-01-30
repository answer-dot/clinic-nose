-- Add missing columns to keywords table
ALTER TABLE public.keywords ADD COLUMN IF NOT EXISTS name TEXT;
ALTER TABLE public.keywords ADD COLUMN IF NOT EXISTS hit_count INTEGER DEFAULT 0;
ALTER TABLE public.keywords ADD COLUMN IF NOT EXISTS is_manual BOOLEAN DEFAULT false;
ALTER TABLE public.keywords ADD COLUMN IF NOT EXISTS manual_rank INTEGER;
ALTER TABLE public.keywords ADD COLUMN IF NOT EXISTS is_hot BOOLEAN DEFAULT false;
ALTER TABLE public.keywords ADD COLUMN IF NOT EXISTS is_new BOOLEAN DEFAULT false;
ALTER TABLE public.keywords ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT now();

-- Add missing columns to events table
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS subtitle TEXT;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS product_ids JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS detail_images JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS event_type TEXT DEFAULT 'event';
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS requirements TEXT;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS target_quantity INTEGER;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS group_buy_price INTEGER;

-- Add missing columns to categories table
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS path TEXT;
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS icon_url TEXT;

-- Add missing columns to banners table (description as alias for subtitle)
ALTER TABLE public.banners ADD COLUMN IF NOT EXISTS description TEXT;

-- Add missing columns to orders table
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS product_id UUID;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS product_name TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS product_image TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS quantity INTEGER DEFAULT 1;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS unit_price INTEGER DEFAULT 0;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS customer_name TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS customer_phone TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS customer_address TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS is_read BOOLEAN DEFAULT false;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS customs_code TEXT;

-- Add missing columns to faqs table
ALTER TABLE public.faqs ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 0;