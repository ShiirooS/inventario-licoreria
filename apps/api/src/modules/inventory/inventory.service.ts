import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomBytes } from 'crypto';
import type { SessionUser } from '@licoreria/contracts/auth';
import type { StockItem, StockMovement, StockUnit } from '@licoreria/contracts/inventory';
import { PrismaService } from '../../kernel/prisma.service';
import { RedisService } from '../../kernel/redis.service';
import { StockLedgerService } from '../../kernel/stock-ledger.service';
import { CreateAdjustmentDto } from './inventory.dto';
import { toStockItem, toStockMovement } from './inventory.mapper';
import { InventoryRepository } from './inventory.repository';

const adjustmentLotCode = (date: Date): string =>
  `ADJ-${date.toISOString().slice(0, 10).replace(/-/g, '')}-${randomBytes(3).toString('hex')}`;

@Injectable()
export class InventoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ledger: StockLedgerService,
    private readonly redis: RedisService,
    private readonly repository: InventoryRepository,
  ) {}

  async stock(lowOnly: boolean): Promise<StockItem[]> {
    const items = (await this.repository.activeProductsWithLots()).map(toStockItem);
    return lowOnly ? items.filter((item) => item.low) : items;
  }

  async movements(productId?: string): Promise<StockMovement[]> {
    return (await this.repository.recentMovements(productId)).map(toStockMovement);
  }

  async adjust(dto: CreateAdjustmentDto, user: SessionUser): Promise<StockItem> {
    this.assertNonZero(dto);
    const item = await this.prisma.$transaction(async (tx) => {
      const product = await this.repository.findUnitsPerCase(tx, dto.productId);
      if (!product) throw new NotFoundException('Product not found');
      const units = dto.quantity * this.unitsFactor(dto.unit, product.unitsPerCase);
      await this.apply(tx, dto, units, user);
      const row = await this.repository.findStockProduct(tx, dto.productId);
      if (!row) throw new NotFoundException('Product not found');
      return toStockItem(row);
    });
    await this.redis.invalidate('reports:');
    return item;
  }

  private assertNonZero(dto: CreateAdjustmentDto): void {
    if (dto.type === 'WASTE' && dto.quantity <= 0) {
      throw new BadRequestException('Waste quantity must be greater than zero');
    }
    if (dto.type === 'ADJUSTMENT' && dto.quantity === 0) {
      throw new BadRequestException('Adjustment quantity cannot be zero');
    }
  }

  private unitsFactor(unit: StockUnit, unitsPerCase: number): number {
    return unit === 'CASE' ? unitsPerCase : 1;
  }

  private async apply(
    tx: Prisma.TransactionClient,
    dto: CreateAdjustmentDto,
    units: number,
    user: SessionUser,
  ): Promise<void> {
    const base = { productId: dto.productId, userId: user.id, reason: dto.reason };
    if (dto.type === 'WASTE') {
      await this.ledger.consume(tx, { ...base, quantity: units, type: 'WASTE' });
    } else if (units < 0) {
      await this.ledger.consume(tx, { ...base, quantity: Math.abs(units), type: 'ADJUSTMENT' });
    } else {
      const unitCostCents = await this.repository.lastLotCostCents(tx, dto.productId);
      await this.ledger.receive(tx, {
        ...base,
        lotCode: adjustmentLotCode(new Date()),
        quantity: units,
        unitCostCents,
        type: 'ADJUSTMENT',
      });
    }
  }
}
