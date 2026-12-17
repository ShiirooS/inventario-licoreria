import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../../kernel/prisma.service';

export type Tx = Prisma.TransactionClient;

const RECEIPT_LIMIT = 100;

@Injectable()
export class PurchasesRepository {
  constructor(private readonly prisma: PrismaService) {}

  findActiveProduct(tx: Tx, id: string) {
    return tx.product.findFirst({ where: { id, active: true } });
  }

  findSupplier(tx: Tx, id: string) {
    return tx.supplier.findUnique({ where: { id } });
  }

  listSuppliers() {
    return this.prisma.supplier.findMany({ orderBy: { name: 'asc' } });
  }

  createSupplier(data: Prisma.SupplierCreateInput) {
    return this.prisma.supplier.create({ data });
  }

  listReceipts() {
    return this.prisma.lot.findMany({
      where: { supplierId: { not: null } },
      orderBy: { receivedAt: 'desc' },
      take: RECEIPT_LIMIT,
      include: { supplier: true, product: true },
    });
  }
}
