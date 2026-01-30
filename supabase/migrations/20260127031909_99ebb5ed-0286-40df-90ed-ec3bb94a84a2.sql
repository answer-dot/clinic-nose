-- Enable realtime for orders table (for admin real-time updates)
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;