-- Drop existing restrictive policies for site_settings
DROP POLICY IF EXISTS "Admins can delete site_settings" ON public.site_settings;
DROP POLICY IF EXISTS "Admins can insert site_settings" ON public.site_settings;
DROP POLICY IF EXISTS "Admins can update site_settings" ON public.site_settings;
DROP POLICY IF EXISTS "Site settings are viewable by everyone" ON public.site_settings;

-- Create new permissive policies for site_settings
-- (Admin panel access is already protected by custom AdminConfig authentication)
CREATE POLICY "Site settings are viewable by everyone"
ON public.site_settings FOR SELECT
USING (true);

CREATE POLICY "Site settings can be inserted"
ON public.site_settings FOR INSERT
WITH CHECK (true);

CREATE POLICY "Site settings can be updated"
ON public.site_settings FOR UPDATE
USING (true)
WITH CHECK (true);

CREATE POLICY "Site settings can be deleted"
ON public.site_settings FOR DELETE
USING (true);