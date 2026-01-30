-- Add group buy fields to products table
ALTER TABLE public.products
ADD COLUMN IF NOT EXISTS is_group_buy boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS group_buy_target integer DEFAULT null,
ADD COLUMN IF NOT EXISTS group_buy_start_date timestamp with time zone DEFAULT null,
ADD COLUMN IF NOT EXISTS group_buy_end_date timestamp with time zone DEFAULT null,
ADD COLUMN IF NOT EXISTS group_buy_price integer DEFAULT null,
ADD COLUMN IF NOT EXISTS group_buy_current_participants integer DEFAULT 0;

-- Add comment for clarity
COMMENT ON COLUMN public.products.is_group_buy IS 'Whether this product is available for group buying';
COMMENT ON COLUMN public.products.group_buy_target IS 'Target quantity for group buy to succeed';
COMMENT ON COLUMN public.products.group_buy_start_date IS 'Group buy start date';
COMMENT ON COLUMN public.products.group_buy_end_date IS 'Group buy end date';
COMMENT ON COLUMN public.products.group_buy_price IS 'Special price for group buy';
COMMENT ON COLUMN public.products.group_buy_current_participants IS 'Current number of participants';