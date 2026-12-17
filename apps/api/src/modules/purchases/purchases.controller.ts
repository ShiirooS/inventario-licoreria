import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import type { Receipt, Supplier } from '@licoreria/contracts/purchases';
import { CurrentUser, Roles } from '../../kernel/auth.guards';
import { FeatureFlagGuard } from '../../kernel/feature-flag.guard';
import type { SessionUser } from '@licoreria/contracts/auth';
import { CreateReceiptDto, CreateSupplierDto } from './purchases.dto';
import { PurchasesService } from './purchases.service';

@Controller('purchases')
@UseGuards(FeatureFlagGuard('module.purchases'))
export class PurchasesController {
  constructor(private readonly purchases: PurchasesService) {}

  @Get('suppliers')
  @Roles('ADMIN', 'WAREHOUSE')
  listSuppliers(): Promise<Supplier[]> {
    return this.purchases.listSuppliers();
  }

  @Post('suppliers')
  @Roles('ADMIN')
  createSupplier(@Body() dto: CreateSupplierDto): Promise<Supplier> {
    return this.purchases.createSupplier(dto);
  }

  @Get('receipts')
  @Roles('ADMIN', 'WAREHOUSE')
  listReceipts(): Promise<Receipt[]> {
    return this.purchases.listReceipts();
  }

  @Post('receipts')
  @Roles('ADMIN', 'WAREHOUSE')
  createReceipt(@Body() dto: CreateReceiptDto, @CurrentUser() user: SessionUser): Promise<Receipt> {
    return this.purchases.createReceipt(dto, user.id);
  }
}
