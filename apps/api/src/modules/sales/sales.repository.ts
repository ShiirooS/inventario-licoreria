import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { PaymentMethod } from '@licoreria/contracts/sales';
import { PrismaService } from '../../kernel/prisma.service';

export const SALE_INCLUDE = {
  user: true,
  items: { include: { product: true } },
} satisfies Prisma.SaleInclude;

export type SaleRecord = Prisma.SaleGetPayload<{ include: typeof SALE_INCLUDE }>;

export interface NewSaleItem {
  productId: string;
  quantity: number;
  unitPriceCents: number;
  taxCents: number;
  subtotalCents: number;
}

export interface NewSale {
  userId: string;
  paymentMethod: PaymentMethod;
  ageConfirmed: boolean;
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
  items: NewSaleItem[];
}

@Injectable()
export class SalesRepository {
  constructor(private readonly prisma: PrismaService) {}

  transaction<T>(work: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    return this.prisma.$transaction((tx) => work(tx));
  }

  findActiveProducts(tx: Prisma.TransactionClient, ids: string[]) {
    return tx.product.findMany({ where: { id: { in: ids }, active: true } });
  }

  createSale(tx: Prisma.TransactionClient, data: NewSale) {
    const { items, ...sale } = data;
    return tx.sale.create({ data: { ...sale, items: { create: items } } });
  }

  findRecent(take: number): Promise<SaleRecord[]> {
    return this.prisma.sale.findMany({ orderBy: { createdAt: 'desc' }, take, include: SALE_INCLUDE });
  }

  findById(id: string): Promise<SaleRecord | null> {
    return this.prisma.sale.findUnique({ where: { id }, include: SALE_INCLUDE });
  }
}
