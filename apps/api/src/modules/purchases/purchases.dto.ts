import { IsIn, IsInt, IsISO8601, IsNotEmpty, IsOptional, IsString, IsUUID, Length, Max, MaxLength, Min } from 'class-validator';
import type { CreateReceiptRequest, CreateSupplierRequest } from '@licoreria/contracts/purchases';
import { STOCK_UNITS, type StockUnit } from '@licoreria/contracts/inventory';

export class CreateSupplierDto implements CreateSupplierRequest {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  ruc?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string;
}

export class CreateReceiptDto implements CreateReceiptRequest {
  @IsUUID()
  supplierId!: string;

  @IsUUID()
  productId!: string;

  @IsString()
  @Length(1, 40)
  lotCode!: string;

  @IsInt()
  @Min(1)
  @Max(100_000)
  quantity!: number;

  @IsIn(STOCK_UNITS)
  unit!: StockUnit;

  @IsInt()
  @Min(0)
  unitCostCents!: number;

  @IsOptional()
  @IsISO8601()
  expiresAt?: string;
}
