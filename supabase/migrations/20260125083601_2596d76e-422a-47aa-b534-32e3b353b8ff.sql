-- Create admin_config table for storing admin settings including password
CREATE TABLE public.admin_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text UNIQUE NOT NULL,
  value text NOT NULL,
  updated_at timestamp with time zone DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.admin_config ENABLE ROW LEVEL SECURITY;

-- Only allow reading via Edge Functions (service role)
-- No direct access from client
CREATE POLICY "No direct access to admin_config"
ON public.admin_config FOR SELECT
USING (false);

CREATE POLICY "No direct insert to admin_config"
ON public.admin_config FOR INSERT
WITH CHECK (false);

CREATE POLICY "No direct update to admin_config"
ON public.admin_config FOR UPDATE
USING (false);

CREATE POLICY "No direct delete to admin_config"
ON public.admin_config FOR DELETE
USING (false);

-- Insert default admin password (same as current ADMIN_PASSWORD secret for migration)
INSERT INTO public.admin_config (key, value)
VALUES ('admin_password', '1234');