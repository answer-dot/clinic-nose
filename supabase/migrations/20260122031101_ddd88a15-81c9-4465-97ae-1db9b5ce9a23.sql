-- Add customs_code column to orders table
ALTER TABLE public.orders 
ADD COLUMN customs_code text;