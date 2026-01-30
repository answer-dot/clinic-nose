-- Add group buy specific columns to events table
ALTER TABLE public.events 
ADD COLUMN IF NOT EXISTS target_quantity integer DEFAULT NULL,
ADD COLUMN IF NOT EXISTS group_buy_price integer DEFAULT NULL;

-- Update event_type default and add comment
COMMENT ON COLUMN public.events.event_type IS 'event or group_buy';
COMMENT ON COLUMN public.events.target_quantity IS 'Target quantity for group buy';
COMMENT ON COLUMN public.events.group_buy_price IS 'Special price for group buy';