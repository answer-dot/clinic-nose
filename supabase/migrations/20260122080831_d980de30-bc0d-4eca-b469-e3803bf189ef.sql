-- Add link_url and detail_images columns to events table
ALTER TABLE public.events 
ADD COLUMN IF NOT EXISTS link_url text DEFAULT NULL,
ADD COLUMN IF NOT EXISTS detail_images text[] DEFAULT '{}';

-- Create creators table for creator page management
CREATE TABLE IF NOT EXISTS public.creators (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  title text,
  description text,
  avatar_url text,
  specialty text,
  badge text,
  link_url text,
  image_url text,
  detail_images text[] DEFAULT '{}',
  display_order integer DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS on creators
ALTER TABLE public.creators ENABLE ROW LEVEL SECURITY;

-- RLS policies for creators
CREATE POLICY "Creators are viewable by everyone" 
ON public.creators 
FOR SELECT 
USING (true);

CREATE POLICY "Authenticated users can insert creators" 
ON public.creators 
FOR INSERT 
WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can update creators" 
ON public.creators 
FOR UPDATE 
USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can delete creators" 
ON public.creators 
FOR DELETE 
USING (auth.role() = 'authenticated');

-- Create storage bucket for events images
INSERT INTO storage.buckets (id, name, public)
VALUES ('events', 'events', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for events bucket
CREATE POLICY "Event images are publicly accessible"
ON storage.objects FOR SELECT
USING (bucket_id = 'events');

CREATE POLICY "Authenticated users can upload event images"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'events' AND auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can update event images"
ON storage.objects FOR UPDATE
USING (bucket_id = 'events' AND auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can delete event images"
ON storage.objects FOR DELETE
USING (bucket_id = 'events' AND auth.role() = 'authenticated');

-- Create storage bucket for creators images
INSERT INTO storage.buckets (id, name, public)
VALUES ('creators', 'creators', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for creators bucket
CREATE POLICY "Creator images are publicly accessible"
ON storage.objects FOR SELECT
USING (bucket_id = 'creators');

CREATE POLICY "Authenticated users can upload creator images"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'creators' AND auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can update creator images"
ON storage.objects FOR UPDATE
USING (bucket_id = 'creators' AND auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can delete creator images"
ON storage.objects FOR DELETE
USING (bucket_id = 'creators' AND auth.role() = 'authenticated');