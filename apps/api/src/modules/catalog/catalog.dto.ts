import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  Min,
} from 'class-validator';
import type {
  CreateProductRequest,
  ProductQuery,
  UpdateProductRequest,
} from '@licoreria/contracts/catalog';

export const TAX_RATES = [0, 7, 10, 15] as const;

export class ProductQueryDto implements ProductQuery {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize: number = 20;
}

export class CreateProductDto implements CreateProductRequest {
  @IsString()
  @Length(4, 32)
  barcode!: string;

  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsUUID()
  categoryId!: string;

  @IsInt()
  @Min(1)
  volumeMl!: number;

  @Min(0)
  @Max(100)
  abv!: number;

  @IsInt()
  @Min(1)
  priceCents!: number;

  @IsIn(TAX_RATES)
  taxRate!: number;

  @IsInt()
  @Min(1)
  unitsPerCase!: number;

  @IsInt()
  @Min(0)
  minStock!: number;
}

export class UpdateProductDto implements UpdateProductRequest {
  @IsOptional()
  @IsString()
  @Length(4, 32)
  barcode?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  volumeMl?: number;

  @IsOptional()
  @Min(0)
  @Max(100)
  abv?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  priceCents?: number;

  @IsOptional()
  @IsIn(TAX_RATES)
  taxRate?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  unitsPerCase?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  minStock?: number;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
