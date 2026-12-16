export interface AuditEntry {
  id: string;
  username: string;
  action: string;
  entity: string;
  entityId: string;
  detail: Record<string, unknown>;
  createdAt: string;
}
