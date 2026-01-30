-- Drop the existing admin policy that lacks WITH CHECK
DROP POLICY IF EXISTS "Admins can manage categories" ON public.categories;

-- Create separate policies with proper USING and WITH CHECK clauses
CREATE POLICY "Admins can insert categories" 
ON public.categories 
FOR INSERT 
TO authenticated
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update categories" 
ON public.categories 
FOR UPDATE 
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete categories" 
ON public.categories 
FOR DELETE 
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));