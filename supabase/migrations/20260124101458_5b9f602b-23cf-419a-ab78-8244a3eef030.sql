-- Fix storage.objects RLS policies for all buckets
DROP POLICY IF EXISTS "Anyone can upload to events bucket" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can update events bucket" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can delete from events bucket" ON storage.objects;
DROP POLICY IF EXISTS "Events images are publicly accessible" ON storage.objects;

-- Create permissive policies for events bucket
CREATE POLICY "Events images are publicly accessible"
ON storage.objects FOR SELECT
USING (bucket_id = 'events');

CREATE POLICY "Anyone can upload to events bucket"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'events');

CREATE POLICY "Anyone can update events bucket"
ON storage.objects FOR UPDATE
USING (bucket_id = 'events')
WITH CHECK (bucket_id = 'events');

CREATE POLICY "Anyone can delete from events bucket"
ON storage.objects FOR DELETE
USING (bucket_id = 'events');

-- Also ensure category-banners bucket has proper policies
DROP POLICY IF EXISTS "Anyone can upload to category-banners" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can update category-banners" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can delete from category-banners" ON storage.objects;
DROP POLICY IF EXISTS "Category banners are publicly accessible" ON storage.objects;

CREATE POLICY "Category banners are publicly accessible"
ON storage.objects FOR SELECT
USING (bucket_id = 'category-banners');

CREATE POLICY "Anyone can upload to category-banners"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'category-banners');

CREATE POLICY "Anyone can update category-banners"
ON storage.objects FOR UPDATE
USING (bucket_id = 'category-banners')
WITH CHECK (bucket_id = 'category-banners');

CREATE POLICY "Anyone can delete from category-banners"
ON storage.objects FOR DELETE
USING (bucket_id = 'category-banners');