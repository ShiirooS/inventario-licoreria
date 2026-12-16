import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../../kernel/prisma.service';
import type { MovementRow, StockProductRow } from './inventory.mapper';

type Tx = Prisma.TransactionClient;

const LOT_SELECT = { select: { quantityRemaining: true, expiresAt: true } } as const;
const STOCK_INCLUDE = { lots: LOT_SELECT } as const;

@Injectable()
export class InventoryRepository {
  constructor(private readonly prisma: PrismaService) {}

  activeProductsWithLots(): Promise<StockProductRow[]> {
    return this.prisma.product.findMany({
      where: { active: true },
      orderBy: { name: 'asc' },
      include: STOCK_INCLUDE,
    });
  }

  findStockProduct(tx: Tx, productId: string): Promise<StockProductRow | null> {
    return tx.product.findUnique({ where: { id: productId }, include: STOCK_INCLUDE });
  }

  findUnitsPerCase(tx: Tx, productId: string): Promise<{ unitsPerCase: number } | null> {
    return tx.product.findUnique({ where: { id: productId }, select: { unitsPerCase: true } });
  }

  async lastLotCostCents(tx: Tx, productId: string): Promise<number> {
    const lot = await tx.lot.findFirst({
      where: { productId },
      orderBy: { receivedAt: 'desc' },
      select: { unitCostCents: true },
    });
    return lot?.unitCostCents ?? 0;
  }

  recentMovements(productId?: string): Promise<MovementRow[]> {
    return this.prisma.stockMovement.findMany({
      where: productId ? { productId } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        product: { select: { name: true } },
        lot: { select: { lotCode: true } },
        user: { select: { username: true } },
      },
    });
  }
}
