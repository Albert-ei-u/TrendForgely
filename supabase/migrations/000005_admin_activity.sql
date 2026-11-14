-- Central activity log for the super-admin console. Keep metadata small and
-- never store passwords, tokens, API keys, or full generated content here.
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id BIGSERIAL PRIMARY KEY,
  actor_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON public.audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON public.audit_logs (actor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON public.audit_logs (action, created_at DESC);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can read audit logs" ON public.audit_logs;
CREATE POLICY "Admins can read audit logs"
  ON public.audit_logs FOR SELECT
  USING (public.is_admin());

-- Only trusted server code writes audit events through the service-role client.
REVOKE INSERT, UPDATE, DELETE ON public.audit_logs FROM anon, authenticated;

-- System-wide read access for the admin console; normal users retain their
-- existing own-row policies.
DROP POLICY IF EXISTS "Admins can read usage" ON public.usage_events;
CREATE POLICY "Admins can read usage" ON public.usage_events FOR SELECT USING (public.is_admin());
DROP POLICY IF EXISTS "Admins can read purchases" ON public.purchases;
CREATE POLICY "Admins can read purchases" ON public.purchases FOR SELECT USING (public.is_admin());
DROP POLICY IF EXISTS "Admins can read subscriptions" ON public.subscriptions;
CREATE POLICY "Admins can read subscriptions" ON public.subscriptions FOR SELECT USING (public.is_admin());
DROP POLICY IF EXISTS "Admins can read credits" ON public.credits;
CREATE POLICY "Admins can read credits" ON public.credits FOR SELECT USING (public.is_admin());
