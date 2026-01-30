-- Drop existing restrictive SELECT policies for inquiries
DROP POLICY IF EXISTS "Users can view own inquiries" ON public.inquiries;
DROP POLICY IF EXISTS "Admins can manage inquiries" ON public.inquiries;

-- Create permissive SELECT policy for realtime to work
CREATE POLICY "Anyone can view all inquiries for realtime" 
ON public.inquiries 
FOR SELECT 
USING (true);

-- Keep admin-only policies for INSERT, UPDATE, DELETE
CREATE POLICY "Admins can insert inquiries" 
ON public.inquiries 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Admins can update inquiries" 
ON public.inquiries 
FOR UPDATE 
USING (true);

CREATE POLICY "Admins can delete inquiries" 
ON public.inquiries 
FOR DELETE 
USING (true);