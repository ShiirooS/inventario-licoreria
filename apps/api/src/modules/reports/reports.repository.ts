import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../kernel/prisma.service';

export interface SalesTotals {
  totalCents: number;
  count: number;
}

export interface StockLotRow {
  lotCode: string;
  productName: string;
  quantityRemaining: number;
  unitCostCents: number;
  expiresAt: Date | null;
}

export interface ActiveProductRow {
  productId: string;
  barcode: string;
  productName: string;
  unitsPerCase: number;
  minStock: number;
  lots: { quantityRemaining: number; expiresAt: Date | null }[];
}

export interface TopSellingRow {
  productId: string;
  productName: string;
  unitsSold: number;
  revenueCents: number;
}

@Injectable()
export class ReportsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async salesSince(since: Date): Promise<SalesTotals> {
    const agg = await this.prisma.sale.aggregate({
      where: { createdAt: { gte: since } },
      _sum: { totalCents: true },
      _count: { _all: true },
    });
    return { totalCents: agg._sum.totalCents ?? 0, count: agg._count._all };
  }

  async findLotsInStock(): Promise<StockLotRow[]> {
    const lots = await this.prisma.lot.findMany({
      where: { quantityRemaining: { gt: 0 } },
      select: {
        lotCode: true,
        quantityRemaining: true,
        unitCostCents: true,
        expiresAt: true,
        product: { select: { name: true } },
      },
    });
    return lots.map((lot) => ({
      lotCode: lot.lotCode,
      productName: lot.product.name,
      quantityRemaining: lot.quantityRemaining,
      unitCostCents: lot.unitCostCents,
      expiresAt: lot.expiresAt,
    }));
  }

  findActiveProducts(): Promise<ActiveProductRow[]> {
    return this.prisma.product.findMany({
      where: { active: true },
      select: {
        id: true,
        barcode: true,
        name: true,
        unitsPerCase: true,
        minStock: true,
        lots: {
          where: { quantityRemaining: { gt: 0 } },
          select: { quantityRemaining: true, expiresAt: true },
        },
      },
    }).then((products) =>
      products.map((product) => ({
        productId: product.id,
        barcode: product.barcode,
        productName: product.name,
        unitsPerCase: product.unitsPerCase,
        minStock: product.minStock,
        lots: product.lots,
      })),
    );
  }

  async findTopSelling(since: Date, take: number): Promise<TopSellingRow[]> {
    const groups = await this.prisma.saleItem.groupBy({
      by: ['productId'],
      where: { sale: { createdAt: { gte: since } } },
      _sum: { quantity: true, subtotalCents: true },
      orderBy: { _sum: { quantity: 'desc' } },
      take,
    });
    const names = await this.prisma.product.findMany({
      where: { id: { in: groups.map((group) => group.productId) } },
      select: { id: true, name: true },
    });
    const nameById = new Map(names.map((product) => [product.id, product.name]));
    return groups.map((group) => ({
      productId: group.productId,
      productName: nameById.get(group.productId) ?? '',
      unitsSold: group._sum.quantity ?? 0,
      revenueCents: group._sum.subtotalCents ?? 0,
    }));
  }
}
