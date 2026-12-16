import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import type { Category } from '@prisma/client';
import type { Product } from '@licoreria/contracts/catalog';
import type { Page } from '@licoreria/contracts/common';
import { Roles } from '../../kernel/auth.guards';
import { FeatureFlagGuard } from '../../kernel/feature-flag.guard';
import { CatalogService } from './catalog.service';
import { CreateProductDto, ProductQueryDto, UpdateProductDto } from './catalog.dto';

@Controller('catalog')
@UseGuards(FeatureFlagGuard('module.catalog'))
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('categories')
  categories(): Promise<Category[]> {
    return this.catalog.categories();
  }

  @Get('products')
  products(@Query() query: ProductQueryDto): Promise<Page<Product>> {
    return this.catalog.listProducts(query);
  }

  @Get('products/:id')
  product(@Param('id', ParseUUIDPipe) id: string): Promise<Product> {
    return this.catalog.findProduct(id);
  }

  @Roles('ADMIN')
  @Post('products')
  createProduct(@Body() dto: CreateProductDto): Promise<Product> {
    return this.catalog.createProduct(dto);
  }

  @Roles('ADMIN')
  @Patch('products/:id')
  updateProduct(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateProductDto): Promise<Product> {
    return this.catalog.updateProduct(id, dto);
  }

  @Roles('ADMIN')
  @Delete('products/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteProduct(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.catalog.deactivateProduct(id);
  }
}
