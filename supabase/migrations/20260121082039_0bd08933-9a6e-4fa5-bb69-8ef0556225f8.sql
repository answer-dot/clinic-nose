-- Add is_adult column to products table
ALTER TABLE public.products
ADD COLUMN is_adult boolean NOT NULL DEFAULT false;

-- Add adult_warning_text to site_settings for legal warnings (will be inserted via app)