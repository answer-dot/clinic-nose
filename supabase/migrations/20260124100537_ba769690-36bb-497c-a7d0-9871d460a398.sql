-- Drop existing restrictive policies on events table
DROP POLICY IF EXISTS "Admins can manage events" ON public.events;

-- Create permissive policies for development (similar to products table)
CREATE POLICY "Anyone can insert events"
ON public.events
FOR INSERT
WITH CHECK (true);

CREATE POLICY "Anyone can update events"
ON public.events
FOR UPDATE
USING (true)
WITH CHECK (true);

CREATE POLICY "Anyone can delete events"
ON public.events
FOR DELETE
USING (true);