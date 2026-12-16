import { ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { RedisService } from '../../kernel/redis.service';
import { CreateProductDto, ProductQueryDto, UpdateProductDto } from './catalog.dto';
import { CatalogRepository } from './catalog.repository';
import { CatalogService } from './catalog.service';

const category = { id: '6f1c2c4e-0b7d-4c1e-9d55-1a2b3c4d5e6f', name: 'Ron' };
const row = {
  id: 'p1',
  barcode: '7501234567890',
  name: 'Ron Viejo',
  categoryId: category.id,
  category: { ...category },
  volumeMl: 750,
  abv: 40,
  priceCents: 1500,
  taxRate: 10,
  unitsPerCase: 12,
  minStock: 2,
  active: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const uniqueError = () =>
  new Prisma.PrismaClientKnownRequestError('Unique constraint failed', { code: 'P2002', clientVersion: 'test' });
const fkError = () =>
  new Prisma.PrismaClientKnownRequestError('Foreign key failed', { code: 'P2003', clientVersion: 'test' });

describe('CatalogService', () => {
  let repository: {
    findActivePage: jest.Mock;
    findById: jest.Mock;
    findCategories: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
  };
  let redis: { cached: jest.Mock; invalidate: jest.Mock };
  let service: CatalogService;

  beforeEach(() => {
    repository = {
      findActivePage: jest.fn().mockResolvedValue({ items: [row], total: 1 }),
      findById: jest.fn().mockResolvedValue(row),
      findCategories: jest.fn().mockResolvedValue([category]),
      create: jest.fn().mockResolvedValue(row),
      update: jest.fn().mockResolvedValue(row),
    };
    redis = {
      cached: jest.fn((_key: string, _ttl: number, load: () => Promise<unknown>) => load()),
      invalidate: jest.fn().mockResolvedValue(undefined),
    };
    service = new CatalogService(repository as unknown as CatalogRepository, redis as unknown as RedisService);
  });

  describe('listProducts', () => {
    it('applies paging defaults and maps rows to the contract shape', async () => {
      const query = Object.assign(new ProductQueryDto(), {});
      const page = await service.listProducts(query);

      expect(repository.findActivePage).toHaveBeenCalledWith({ search: '', categoryId: '', page: 1, pageSize: 20 });
      expect(page).toEqual({
        items: [
          {
            id: 'p1',
            barcode: '7501234567890',
            name: 'Ron Viejo',
            category,
            volumeMl: 750,
            abv: 40,
            priceCents: 1500,
            taxRate: 10,
            unitsPerCase: 12,
            minStock: 2,
            active: true,
          },
        ],
        total: 1,
        page: 1,
        pageSize: 20,
      });
    });

    it('keys the cache by every query field', async () => {
      await service.listProducts(Object.assign(new ProductQueryDto(), { search: 'ron', categoryId: category.id, page: 3, pageSize: 5 }));
      expect(redis.cached.mock.calls[0][0]).toBe(
        `catalog:products:${JSON.stringify(['ron', category.id, 3, 5])}`,
      );
      expect(redis.cached.mock.calls[0][1]).toBe(60);
    });
  });

  describe('createProduct', () => {
    const dto = { ...row, categoryId: category.id } as unknown as CreateProductDto;

    it('invalidates the catalog cache after writing', async () => {
      await service.createProduct(dto);
      expect(repository.create).toHaveBeenCalledTimes(1);
      expect(redis.invalidate).toHaveBeenCalledWith('catalog:');
    });

    it('answers 409 when the barcode is taken', async () => {
      repository.create.mockRejectedValue(uniqueError());
      await expect(service.createProduct(dto)).rejects.toBeInstanceOf(ConflictException);
      expect(redis.invalidate).not.toHaveBeenCalled();
    });

    it('answers 404 when the category does not exist', async () => {
      repository.create.mockRejectedValue(fkError());
      await expect(service.createProduct(dto)).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('updateProduct', () => {
    const dto = { name: 'Ron Añejo' } as UpdateProductDto;

    it('answers 404 for a missing product without writing', async () => {
      repository.findById.mockResolvedValue(null);
      await expect(service.updateProduct('missing', dto)).rejects.toBeInstanceOf(NotFoundException);
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('answers 409 on a duplicate barcode and does not invalidate', async () => {
      repository.update.mockRejectedValue(uniqueError());
      await expect(service.updateProduct('p1', { barcode: '7501234500000' })).rejects.toBeInstanceOf(ConflictException);
      expect(redis.invalidate).not.toHaveBeenCalled();
    });

    it('invalidates the catalog cache after a successful update', async () => {
      await service.updateProduct('p1', dto);
      expect(repository.update).toHaveBeenCalledWith('p1', dto);
      expect(redis.invalidate).toHaveBeenCalledWith('catalog:');
    });
  });

  describe('deactivateProduct', () => {
    it('soft deletes by setting active to false and invalidates the cache', async () => {
      await service.deactivateProduct('p1');
      expect(repository.update).toHaveBeenCalledWith('p1', { active: false });
      expect(redis.invalidate).toHaveBeenCalledWith('catalog:');
    });

    it('answers 404 for a missing product', async () => {
      repository.findById.mockResolvedValue(null);
      await expect(service.deactivateProduct('missing')).rejects.toBeInstanceOf(NotFoundException);
      expect(repository.update).not.toHaveBeenCalled();
    });
  });
});
