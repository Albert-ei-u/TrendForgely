import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/types/database";

export type AuditEvent = {
  actorId?: string | null;
  action: string;
  entityType?: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
};

/** Best-effort audit logging. An audit failure must not break the user action. */
export async function recordAuditEvent(event: AuditEvent) {
  const admin = createAdminClient();
  if (!admin) return;
  await admin.from("audit_logs").insert({
    actor_id: event.actorId ?? null,
    action: event.action,
    entity_type: event.entityType ?? null,
    entity_id: event.entityId ?? null,
    metadata: (event.metadata ?? {}) as Json,
  });
}
