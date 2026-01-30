-- Add description column to categories table for category descriptions
ALTER TABLE public.categories 
ADD COLUMN description text DEFAULT NULL;

-- Add comment to clarify the column purpose
COMMENT ON COLUMN public.categories.description IS 'Category description text shown on the category page header';