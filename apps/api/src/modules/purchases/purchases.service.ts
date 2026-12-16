import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { Receipt, Supplier, CreateReceiptRequest, CreateSupplierRequest } from '@licoreria/contracts/purchases';
import { PrismaService } from '../../kernel/prisma.service';
import { RedisService } from '../../kernel/redis.service';
import { StockLedgerService } from '../../kernel/stock-ledger.service';
import { PurchasesRepository } from './purchases.repository';

const DUPLICATE_KEY = 'P2002';

@Injectable()
export class PurchasesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly repository: PurchasesRepository,
    private readonly ledger: StockLedgerService,
    private readonly redis: RedisService,
  ) {}

  async listSuppliers(): Promise<Supplier[]> {
    return this.repository.listSuppliers();
  }

  async createSupplier(dto: CreateSupplierRequest): Promise<Supplier> {
    try {
      return await this.repository.createSupplier({ name: dto.name, ruc: dto.ruc, phone: dto.phone });
    } catch (error) {
      if ((error as { code?: unknown }).code === DUPLICATE_KEY) {
        throw new ConflictException(`Supplier ${dto.name} already exists`);
      }
      throw error;
    }
  }

  async listReceipts(): Promise<Receipt[]> {
    const lots = await this.repository.listReceipts();
    return lots.map((lot) => ({
      id: lot.id,
      supplierName: lot.supplier?.name ?? '',
      productName: lot.product.name,
      lotCode: lot.lotCode,
      quantityReceived: lot.quantityReceived,
      quantityRemaining: lot.quantityRemaining,
      unitCostCents: lot.unitCostCents,
      expiresAt: lot.expiresAt?.toISOString() ?? null,
      receivedAt: lot.receivedAt.toISOString(),
    }));
  }

  async createReceipt(dto: CreateReceiptRequest, userId: string): Promise<Receipt> {
    const expiresAt = dto.expiresAt ? new Date(dto.expiresAt) : undefined;
    if (expiresAt && expiresAt.getTime() < Date.now()) {
      throw new BadRequestException('expiresAt must not be in the past');
    }

    const receipt = await this.prisma.$transaction(async (tx) => {
      const product = await this.repository.findActiveProduct(tx, dto.productId);
      if (!product) throw new NotFoundException('Product not found');
      const supplier = await this.repository.findSupplier(tx, dto.supplierId);
      if (!supplier) throw new NotFoundException('Supplier not found');

      const units = dto.quantity * (dto.unit === 'CASE' ? product.unitsPerCase : 1);
      const lot = await this.ledger.receive(tx, {
        productId: product.id,
        lotCode: dto.lotCode,
        quantity: units,
        unitCostCents: dto.unitCostCents,
        userId,
        type: 'ENTRY',
        supplierId: supplier.id,
        expiresAt,
      });

      return {
        id: lot.id,
        supplierName: supplier.name,
        productName: product.name,
        lotCode: lot.lotCode,
        quantityReceived: lot.quantityReceived,
        quantityRemaining: lot.quantityRemaining,
        unitCostCents: lot.unitCostCents,
        expiresAt: lot.expiresAt?.toISOString() ?? null,
        receivedAt: lot.receivedAt.toISOString(),
      };
    });

    await this.redis.invalidate('reports:');
    return receipt;
  }
}
