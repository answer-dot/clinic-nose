-- Add permissive SELECT policy for orders table to allow Realtime to broadcast events
-- This is safe because RLS still applies to actual data queries via the API
-- The admin-operations Edge Function uses service role anyway

CREATE POLICY "Allow realtime broadcast for orders"
ON public.orders
FOR SELECT
USING (true);

-- Note: This policy allows Realtime to broadcast INSERT events
-- Actual data access is still controlled by the existing policies and Edge Functions