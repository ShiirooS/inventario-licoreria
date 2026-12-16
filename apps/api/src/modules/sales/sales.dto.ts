import { ArrayMaxSize, ArrayMinSize, IsBoolean, IsIn, IsInt, IsUUID, Max, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { CreateSaleRequest, PAYMENT_METHODS, PaymentMethod } from '@licoreria/contracts/sales';

export class SaleItemDto {
  @IsUUID()
  productId!: string;

  @IsInt()
  @Min(1)
  @Max(1000)
  quantity!: number;
}

export class CreateSaleDto implements CreateSaleRequest {
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => SaleItemDto)
  items!: SaleItemDto[];

  @IsIn(PAYMENT_METHODS)
  paymentMethod!: PaymentMethod;

  @IsBoolean()
  ageConfirmed!: boolean;
}
