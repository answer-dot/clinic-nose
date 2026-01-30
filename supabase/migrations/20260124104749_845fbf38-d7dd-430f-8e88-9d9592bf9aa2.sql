-- Drop existing restrictive policies on keywords table
DROP POLICY IF EXISTS "Admins can delete keywords" ON public.keywords;
DROP POLICY IF EXISTS "Admins can insert keywords" ON public.keywords;
DROP POLICY IF EXISTS "Admins can update keywords" ON public.keywords;
DROP POLICY IF EXISTS "Keywords are viewable by everyone" ON public.keywords;

-- Create permissive policies for keywords (matching other tables)
CREATE POLICY "Anyone can view keywords" 
ON public.keywords 
FOR SELECT 
USING (true);

CREATE POLICY "Anyone can insert keywords" 
ON public.keywords 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Anyone can update keywords" 
ON public.keywords 
FOR UPDATE 
USING (true)
WITH CHECK (true);

CREATE POLICY "Anyone can delete keywords" 
ON public.keywords 
FOR DELETE 
USING (true);