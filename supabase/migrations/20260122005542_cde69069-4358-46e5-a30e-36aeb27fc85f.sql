-- Add user_id column to orders table for tracking member orders
ALTER TABLE public.orders 
ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;

-- Create index for faster user order lookups
CREATE INDEX idx_orders_user_id ON public.orders(user_id);

-- Update RLS policy for users to view their own orders
CREATE POLICY "Users can view their own orders"
ON public.orders
FOR SELECT
USING (auth.uid() = user_id OR user_id IS NULL);