-- Supports stable organization-scoped audit log pagination by timestamp and id.
CREATE INDEX "AuditLog_organizationId_createdAt_id_idx"
ON "AuditLog"("organizationId", "createdAt", "id");
