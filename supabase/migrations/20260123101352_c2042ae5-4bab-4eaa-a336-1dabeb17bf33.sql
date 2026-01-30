-- Add banner_image_url column to events table for mid-page event banner
ALTER TABLE public.events 
ADD COLUMN IF NOT EXISTS banner_image_url text;