import { Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import type { SessionUser } from '@licoreria/contracts/auth';
import type { Sale, SaleItem } from '@licoreria/contracts/sales';
import { lineTaxCents } from '@licoreria/contracts/tax';
import { RedisService } from '../../kernel/redis.service';
import { StockLedgerService } from '../../kernel/stock-ledger.service';
import { CreateSaleDto, SaleItemDto } from './sales.dto';
import { SalesRepository, SaleRecord } from './sales.repository';

interface PricedProduct {
  id: string;
  name: string;
  abv: number;
  priceCents: number;
  taxRate: number;
}

const RECENT_LIMIT = 50;

const mergeQuantities = (items: SaleItemDto[]): Map<string, number> =>
  items.reduce(
    (quantities, { productId, quantity }) => quantities.set(productId, (quantities.get(productId) ?? 0) + quantity),
    new Map<string, number>(),
  );

const priceLine = (product: PricedProduct, quantity: number): SaleItem => {
  const subtotalCents = product.priceCents * quantity;
  return {
    productId: product.id,
    productName: product.name,
    quantity,
    unitPriceCents: product.priceCents,
    taxCents: lineTaxCents(product.priceCents, quantity, product.taxRate),
    subtotalCents,
  };
};

const sum = (values: number[]): number => values.reduce((total, value) => total + value, 0);

const toSale = (record: SaleRecord): Sale => ({
  id: record.id,
  number: record.number,
  cashier: record.user.fullName,
  paymentMethod: record.paymentMethod,
  items: record.items.map((item) => ({
    productId: item.productId,
    productName: item.product.name,
    quantity: item.quantity,
    unitPriceCents: item.unitPriceCents,
    taxCents: item.taxCents,
    subtotalCents: item.subtotalCents,
  })),
  subtotalCents: record.subtotalCents,
  taxCents: record.taxCents,
  totalCents: record.totalCents,
  createdAt: record.createdAt.toISOString(),
});

@Injectable()
export class SalesService {
  constructor(
    private readonly repository: SalesRepository,
    private readonly ledger: StockLedgerService,
    private readonly redis: RedisService,
  ) {}

  async checkout(dto: CreateSaleDto, user: SessionUser): Promise<Sale> {
    const quantities = mergeQuantities(dto.items);
    const productIds = [...quantities.keys()];

    const sale = await this.repository.transaction(async (tx) => {
      await this.ledger.lock(tx, productIds);
      const products = await this.repository.findActiveProducts(tx, productIds);
      if (products.length !== productIds.length) throw new NotFoundException('Product not found');
      if (!dto.ageConfirmed && products.some((product) => product.abv > 0)) {
        throw new UnprocessableEntityException('Age confirmation is required for alcoholic products');
      }

      const lines = products.map((product) => priceLine(product, quantities.get(product.id) ?? 0));
      const subtotalCents = sum(lines.map((line) => line.subtotalCents));
      const taxCents = sum(lines.map((line) => line.taxCents));
      const created = await this.repository.createSale(tx, {
        userId: user.id,
        paymentMethod: dto.paymentMethod,
        ageConfirmed: dto.ageConfirmed,
        subtotalCents,
        taxCents,
        totalCents: subtotalCents + taxCents,
        items: lines.map(({ productId, quantity, unitPriceCents, taxCents: lineTax, subtotalCents: lineSubtotal }) => ({
          productId,
          quantity,
          unitPriceCents,
          taxCents: lineTax,
          subtotalCents: lineSubtotal,
        })),
      });

      for (const line of lines) {
        await this.ledger.consume(tx, {
          productId: line.productId,
          quantity: line.quantity,
          userId: user.id,
          type: 'SALE',
          saleId: created.id,
        });
      }

      return {
        id: created.id,
        number: created.number,
        cashier: user.fullName,
        paymentMethod: dto.paymentMethod,
        items: lines,
        subtotalCents,
        taxCents,
        totalCents: subtotalCents + taxCents,
        createdAt: created.createdAt.toISOString(),
      } satisfies Sale;
    });

    await this.redis.invalidate('reports:');
    return sale;
  }

  async list(): Promise<Sale[]> {
    const records = await this.repository.findRecent(RECENT_LIMIT);
    return records.map(toSale);
  }

  async findOne(id: string): Promise<Sale> {
    const record = await this.repository.findById(id);
    if (!record) throw new NotFoundException('Sale not found');
    return toSale(record);
  }
}
