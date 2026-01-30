-- Drop existing restrictive policies on keywords table
DROP POLICY IF EXISTS "Admins can manage keywords" ON public.keywords;

-- Create permissive policies for development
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