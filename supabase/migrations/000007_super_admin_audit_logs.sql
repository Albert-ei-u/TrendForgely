-- Audit logs and live activity are visible to super admins only.
DROP POLICY IF EXISTS "Admins can read audit logs" ON public.audit_logs;
DROP POLICY IF EXISTS "Super admins can read audit logs" ON public.audit_logs;
CREATE POLICY "Super admins can read audit logs"
  ON public.audit_logs FOR SELECT
  USING (public.is_super_admin());
