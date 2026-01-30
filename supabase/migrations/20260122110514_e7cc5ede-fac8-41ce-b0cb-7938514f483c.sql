-- Add event_type column for announcement/event distinction
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS event_type text NOT NULL DEFAULT 'event';

-- Add requirements column for announcement applications
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS requirements text;

-- Add a comment to explain the column
COMMENT ON COLUMN public.events.event_type IS 'Type of event: event (이벤트) or announcement (공고)';