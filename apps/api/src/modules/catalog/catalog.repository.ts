import { Injectable } from '@nestjs/common';
import type { Category } from '@prisma/client';
import type { ProductQuery, CreateProductRequest, UpdateProductRequest } from '@licoreria/contracts/catalog';
import { PrismaService } from '../../kernel/prisma.service';
import { ProductWithCategory } from './catalog.mapper';

const include = { category: true } as const;

@Injectable()
export class CatalogRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findActivePage(query: Required<Pick<ProductQuery, 'page' | 'pageSize'>> & ProductQuery): Promise<{
    items: ProductWithCategory[];
    total: number;
  }> {
    const where = this.activeWhere(query);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        include,
        orderBy: { name: 'asc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.product.count({ where }),
    ]);
    return { items, total };
  }

  findById(id: string): Promise<ProductWithCategory | null> {
    return this.prisma.product.findUnique({ where: { id }, include });
  }

  findCategories(): Promise<Category[]> {
    return this.prisma.category.findMany({ orderBy: { name: 'asc' } });
  }

  create(data: CreateProductRequest): Promise<ProductWithCategory> {
    return this.prisma.product.create({ data, include });
  }

  update(id: string, data: UpdateProductRequest): Promise<ProductWithCategory> {
    return this.prisma.product.update({ where: { id }, data, include });
  }

  private activeWhere(query: ProductQuery) {
    const search = query.search?.trim();
    return {
      active: true,
      ...(query.categoryId && { categoryId: query.categoryId }),
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' as const } },
          { barcode: { contains: search, mode: 'insensitive' as const } },
        ],
      }),
    };
  }
}
