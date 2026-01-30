-- Create storage bucket for category banner images
INSERT INTO storage.buckets (id, name, public) VALUES ('category-banners', 'category-banners', true);

-- Create policy to allow public read access
CREATE POLICY "Public can view category banners" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'category-banners');

-- Create policy to allow admin users to upload/update/delete banners
CREATE POLICY "Admins can manage category banners" 
ON storage.objects 
FOR ALL 
USING (bucket_id = 'category-banners');
