-- Drop existing insert/update/delete policies
DROP POLICY IF EXISTS "Authenticated can insert categories" ON public.categories;
DROP POLICY IF EXISTS "Authenticated can update categories" ON public.categories;
DROP POLICY IF EXISTS "Authenticated can delete categories" ON public.categories;

-- Create policies that allow BOTH authenticated AND anon users (development mode)
CREATE POLICY "Anyone can insert categories"
ON public.categories
FOR INSERT
WITH CHECK (true);

CREATE POLICY "Anyone can update categories"
ON public.categories
FOR UPDATE
USING (true)
WITH CHECK (true);

CREATE POLICY "Anyone can delete categories"
ON public.categories
FOR DELETE
USING (true);