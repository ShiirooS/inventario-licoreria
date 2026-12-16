import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, IsUUID, Length } from 'class-validator';
import { CreateAdjustmentRequest, STOCK_UNITS, StockUnit } from '@licoreria/contracts/inventory';

export class StockQueryDto {
  /** Parsed from the raw query so that "false" is never read as true. */
  @Transform(({ obj, key }: { obj: Record<string, unknown>; key: string }) => obj[key] === true || obj[key] === 'true')
  @IsBoolean()
  lowOnly = false;
}

export class MovementsQueryDto {
  @IsOptional()
  @IsUUID()
  productId?: string;
}

export class CreateAdjustmentDto implements CreateAdjustmentRequest {
  @IsUUID()
  productId!: string;

  @IsIn(['WASTE', 'ADJUSTMENT'])
  type!: 'WASTE' | 'ADJUSTMENT';

  @IsInt()
  quantity!: number;

  @IsIn(STOCK_UNITS)
  unit!: StockUnit;

  @IsString()
  @Length(3, 200)
  reason!: string;
}
