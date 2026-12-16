import { Injectable } from '@nestjs/common';
import type { AuditEntry } from '@licoreria/contracts/audit';
import { AuditLogRow, AuditRepository } from './audit.repository';

export const AUDIT_PAGE_SIZE = 100;

export const toAuditEntry = (row: AuditLogRow): AuditEntry => ({
  id: row.id,
  username: row.username,
  action: row.action,
  entity: row.entity,
  entityId: row.entityId,
  detail: (row.detail ?? {}) as Record<string, unknown>,
  createdAt: row.createdAt.toISOString(),
});

@Injectable()
export class AuditService {
  constructor(private readonly audit: AuditRepository) {}

  async listRecent(): Promise<AuditEntry[]> {
    const rows = await this.audit.findRecent(AUDIT_PAGE_SIZE);
    return rows.map(toAuditEntry);
  }
}
