import { ConflictException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { StockLedgerService } from './stock-ledger.service';

const lot = (id: string, quantityRemaining: number) => ({ id, quantityRemaining });

const fakeTx = (lots: ReturnType<typeof lot>[]) => {
  const tx = {
    $queryRaw: jest.fn().mockResolvedValue([{ id: 'p1' }]),
    lot: {
      findMany: jest.fn().mockResolvedValue(lots),
      aggregate: jest.fn().mockResolvedValue({
        _sum: { quantityRemaining: lots.reduce((sum, item) => sum + item.quantityRemaining, 0) },
      }),
      update: jest.fn(),
    },
    stockMovement: { create: jest.fn() },
    auditLog: { create: jest.fn() },
  };
  return { tx, client: tx as unknown as Prisma.TransactionClient };
};

describe('StockLedgerService.consume', () => {
  const ledger = new StockLedgerService();
  const sale = { productId: 'p1', userId: 'u1', type: 'SALE' as const };

  it('drains the oldest lot before touching the next one', async () => {
    const { tx, client } = fakeTx([lot('old', 3), lot('new', 10)]);
    await ledger.consume(client, { ...sale, quantity: 5 });

    expect(tx.lot.update.mock.calls.map(([call]) => [call.where.id, call.data.quantityRemaining.decrement])).toEqual([
      ['old', 3],
      ['new', 2],
    ]);
    expect(tx.stockMovement.create.mock.calls.map(([call]) => call.data.balanceAfter)).toEqual([10, 8]);
    expect(tx.auditLog.create).toHaveBeenCalledTimes(2);
  });

  it('rejects the whole operation when stock is short', async () => {
    const { tx, client } = fakeTx([lot('old', 3)]);
    await expect(ledger.consume(client, { ...sale, quantity: 4 })).rejects.toBeInstanceOf(ConflictException);
    expect(tx.lot.update).not.toHaveBeenCalled();
  });

  it('filters expired lots for sales but not for waste', async () => {
    const { tx, client } = fakeTx([lot('old', 3)]);
    await ledger.consume(client, { ...sale, quantity: 1 });
    await ledger.consume(client, { ...sale, type: 'WASTE', quantity: 1 });

    expect(tx.lot.findMany.mock.calls[0][0].where.OR).toBeDefined();
    expect(tx.lot.findMany.mock.calls[1][0].where.OR).toBeUndefined();
  });
});
