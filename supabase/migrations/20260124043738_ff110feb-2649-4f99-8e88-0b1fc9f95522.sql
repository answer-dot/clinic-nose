-- Drop restrictive admin-only policy for products management
DROP POLICY IF EXISTS "Admins can manage products" ON public.products;

-- Create open policies for development/testing
CREATE POLICY "Anyone can insert products" 
ON public.products 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Anyone can update products" 
ON public.products 
FOR UPDATE 
USING (true) 
WITH CHECK (true);

CREATE POLICY "Anyone can delete products" 
ON public.products 
FOR DELETE 
USING (true);