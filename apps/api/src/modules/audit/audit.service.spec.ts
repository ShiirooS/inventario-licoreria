import type { AuditRepository, AuditLogRow } from './audit.repository';
import { AuditService, AUDIT_PAGE_SIZE, toAuditEntry } from './audit.service';

describe('audit mapping', () => {
  it('maps a log row to AuditEntry with username and ISO createdAt', () => {
    const row: AuditLogRow = {
      id: 'a1',
      username: 'maria',
      action: 'SALE_CREATED',
      entity: 'Sale',
      entityId: 's1',
      detail: { totalCents: 1500 },
      createdAt: new Date('2026-12-16T18:00:00Z'),
    };
    expect(toAuditEntry(row)).toEqual({
      id: 'a1',
      username: 'maria',
      action: 'SALE_CREATED',
      entity: 'Sale',
      entityId: 's1',
      detail: { totalCents: 1500 },
      createdAt: '2026-12-16T18:00:00.000Z',
    });
  });

  it('requests the newest 100 entries and returns them mapped', async () => {
    const repo = {
      findRecent: jest.fn().mockResolvedValue([
        { id: 'a2', username: 'luis', action: 'WASTE', entity: 'Lot', entityId: 'l1', detail: null, createdAt: new Date(0) },
      ]),
    };
    const service = new AuditService(repo as unknown as AuditRepository);
    const entries = await service.listRecent();
    expect(repo.findRecent).toHaveBeenCalledWith(AUDIT_PAGE_SIZE);
    expect(AUDIT_PAGE_SIZE).toBe(100);
    expect(entries).toEqual([expect.objectContaining({ id: 'a2', username: 'luis', detail: {} })]);
  });
});
