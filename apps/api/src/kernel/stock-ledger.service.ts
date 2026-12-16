import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Lot, MovementType, Prisma } from '@prisma/client';

type Tx = Prisma.TransactionClient;

export interface ReceiveInput {
  productId: string;
  lotCode: string;
  quantity: number;
  unitCostCents: number;
  userId: string;
  type: 'ENTRY' | 'ADJUSTMENT';
  supplierId?: string;
  expiresAt?: Date;
  reason?: string;
}

export interface ConsumeInput {
  productId: string;
  quantity: number;
  userId: string;
  type: 'SALE' | 'WASTE' | 'ADJUSTMENT';
  saleId?: string;
  reason?: string;
}

/**
 * The only code allowed to change stock. Every change locks the product row, writes the kardex
 * and the audit log in the caller's transaction, so stock, kardex and audit can never disagree.
 */
@Injectable()
export class StockLedgerService {
  /** Locks products in id order. Call it first when one transaction touches several products. */
  async lock(tx: Tx, productIds: string[]): Promise<void> {
    const ids = [...new Set(productIds)].sort();
    const rows = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "Product" WHERE "id" IN (${Prisma.join(ids)}) ORDER BY "id" FOR UPDATE`;
    if (rows.length !== ids.length) throw new NotFoundException('Product not found');
  }

  async balance(tx: Tx, productId: string): Promise<number> {
    const { _sum } = await tx.lot.aggregate({ where: { productId }, _sum: { quantityRemaining: true } });
    return _sum.quantityRemaining ?? 0;
  }

  async receive(tx: Tx, input: ReceiveInput): Promise<Lot> {
    const { productId, lotCode, quantity, unitCostCents, supplierId, expiresAt } = input;
    await this.lock(tx, [productId]);
    const existing = await tx.lot.findUnique({ where: { productId_lotCode: { productId, lotCode } } });
    if (existing) throw new ConflictException(`Lot ${lotCode} already exists for this product`);

    const lot = await tx.lot.create({
      data: {
        productId,
        lotCode,
        unitCostCents,
        supplierId,
        expiresAt,
        quantityReceived: quantity,
        quantityRemaining: quantity,
      },
    });
    await this.record(tx, input, lot.id, quantity, await this.balance(tx, productId));
    return lot;
  }

  /** Takes units from the oldest lots first (FIFO). Expired lots can be wasted or adjusted, never sold. */
  async consume(tx: Tx, input: ConsumeInput): Promise<void> {
    const { productId, quantity, type } = input;
    await this.lock(tx, [productId]);
    const lots = await tx.lot.findMany({
      where: {
        productId,
        quantityRemaining: { gt: 0 },
        ...(type === 'SALE' && { OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] }),
      },
      orderBy: [{ receivedAt: 'asc' }, { id: 'asc' }],
    });
    const available = lots.reduce((sum, lot) => sum + lot.quantityRemaining, 0);
    if (available < quantity) {
      throw new ConflictException(`Insufficient stock: ${available} available, ${quantity} requested`);
    }

    let balance = await this.balance(tx, productId);
    let pending = quantity;
    for (const lot of lots) {
      if (pending === 0) break;
      const taken = Math.min(pending, lot.quantityRemaining);
      await tx.lot.update({ where: { id: lot.id }, data: { quantityRemaining: { decrement: taken } } });
      pending -= taken;
      balance -= taken;
      await this.record(tx, input, lot.id, -taken, balance);
    }
  }

  private async record(
    tx: Tx,
    input: { productId: string; userId: string; type: MovementType; reason?: string; saleId?: string },
    lotId: string,
    quantity: number,
    balanceAfter: number,
  ): Promise<void> {
    const { productId, userId, type, reason, saleId } = input;
    await tx.stockMovement.create({
      data: { productId, lotId, type, quantity, balanceAfter, reason, saleId, userId },
    });
    await tx.auditLog.create({
      data: {
        userId,
        action: `stock.${type.toLowerCase()}`,
        entity: 'Product',
        entityId: productId,
        detail: { lotId, quantity, balanceAfter, reason: reason ?? null, saleId: saleId ?? null },
      },
    });
  }
}
