import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Category } from '@prisma/client';
import type { Product } from '@licoreria/contracts/catalog';
import type { Page } from '@licoreria/contracts/common';
import { RedisService } from '../../kernel/redis.service';
import { CreateProductDto, ProductQueryDto, UpdateProductDto } from './catalog.dto';
import { CatalogRepository } from './catalog.repository';
import { toProduct } from './catalog.mapper';

const CACHE_PREFIX = 'catalog:';
const TTL_SECONDS = 60;

@Injectable()
export class CatalogService {
  constructor(
    private readonly repository: CatalogRepository,
    private readonly redis: RedisService,
  ) {}

  categories(): Promise<Category[]> {
    return this.redis.cached(`${CACHE_PREFIX}categories`, TTL_SECONDS, () => this.repository.findCategories());
  }

  listProducts(query: ProductQueryDto): Promise<Page<Product>> {
    const { search = '', categoryId = '', page, pageSize } = query;
    const key = `${CACHE_PREFIX}products:${JSON.stringify([search, categoryId, page, pageSize])}`;
    return this.redis.cached(key, TTL_SECONDS, async () => {
      const { items, total } = await this.repository.findActivePage({ search, categoryId, page, pageSize });
      return { items: items.map(toProduct), total, page, pageSize };
    });
  }

  async findProduct(id: string): Promise<Product> {
    return toProduct(await this.requireProduct(id));
  }

  async createProduct(dto: CreateProductDto): Promise<Product> {
    const product = await this.write(() => this.repository.create(dto));
    await this.redis.invalidate(CACHE_PREFIX);
    return toProduct(product);
  }

  async updateProduct(id: string, dto: UpdateProductDto): Promise<Product> {
    await this.requireProduct(id);
    const product = await this.write(() => this.repository.update(id, dto));
    await this.redis.invalidate(CACHE_PREFIX);
    return toProduct(product);
  }

  async deactivateProduct(id: string): Promise<void> {
    await this.requireProduct(id);
    await this.write(() => this.repository.update(id, { active: false }));
    await this.redis.invalidate(CACHE_PREFIX);
  }

  private async requireProduct(id: string) {
    const product = await this.repository.findById(id);
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  private async write<T>(action: () => Promise<T>): Promise<T> {
    try {
      return await action();
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') throw new ConflictException('Barcode already exists');
        if (error.code === 'P2003') throw new NotFoundException('Category not found');
        if (error.code === 'P2025') throw new NotFoundException('Product not found');
      }
      throw error;
    }
  }
}
