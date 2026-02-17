-- SQL schema suggestion for `email_logs` (Postgres / Supabase)

CREATE TABLE IF NOT EXISTS public.email_logs (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  shop_id text,
  recipients jsonb,
  subject text,
  sender jsonb,
  provider text,
  provider_message_id text,
  provider_response jsonb,
  status text,
  error text,
  created_at timestamptz DEFAULT now()
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_email_logs_shop_id ON public.email_logs (shop_id);
CREATE INDEX IF NOT EXISTS idx_email_logs_created_at ON public.email_logs (created_at DESC);
