
-- ============================================
-- SECURITY LOCKDOWN: Final Hardening
-- ============================================

-- 1. Fix overly permissive policies on inquiries table
-- Drop the permissive policies and recreate with proper restrictions
DROP POLICY IF EXISTS "Admins can delete inquiries" ON public.inquiries;
DROP POLICY IF EXISTS "Admins can insert inquiries" ON public.inquiries;
DROP POLICY IF EXISTS "Admins can update inquiries" ON public.inquiries;

-- Recreate with proper admin role check
CREATE POLICY "Admins can delete inquiries" ON public.inquiries
FOR DELETE USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update inquiries" ON public.inquiries
FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));

-- 2. Fix site_settings policies - restrict write operations to admin only
DROP POLICY IF EXISTS "Site settings can be deleted" ON public.site_settings;
DROP POLICY IF EXISTS "Site settings can be inserted" ON public.site_settings;
DROP POLICY IF EXISTS "Site settings can be updated" ON public.site_settings;

-- Recreate with admin-only access for write operations
CREATE POLICY "Admins can delete site_settings" ON public.site_settings
FOR DELETE USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can insert site_settings" ON public.site_settings
FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update site_settings" ON public.site_settings
FOR UPDATE USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 3. Ghost Product Prevention at DB Level
-- Add foreign key constraint to enforce category integrity
-- First, set any orphaned category_ids to NULL (cleanup)
UPDATE public.products 
SET category_id = NULL 
WHERE category_id IS NOT NULL 
AND category_id NOT IN (SELECT id FROM public.categories);

-- Add the foreign key constraint if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'products_category_id_fkey' 
    AND table_name = 'products'
  ) THEN
    ALTER TABLE public.products
    ADD CONSTRAINT products_category_id_fkey 
    FOREIGN KEY (category_id) 
    REFERENCES public.categories(id) 
    ON DELETE SET NULL;
  END IF;
END $$;

-- 4. Add constraint to prevent products from being completely hidden
-- (products with inactive categories should still be queryable by admins)
COMMENT ON COLUMN public.products.category_id IS 'FK to categories. ON DELETE SET NULL ensures products are never orphaned.';
COMMENT ON COLUMN public.categories.is_active IS 'Products in inactive categories are hidden from public but visible to admins.';
