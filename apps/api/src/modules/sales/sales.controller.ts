import { Body, Controller, Get, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import type { Sale } from '@licoreria/contracts/sales';
import type { SessionUser } from '@licoreria/contracts/auth';
import { CurrentUser, Roles } from '../../kernel/auth.guards';
import { FeatureFlagGuard } from '../../kernel/feature-flag.guard';
import { CreateSaleDto } from './sales.dto';
import { SalesService } from './sales.service';

@Controller('sales')
@UseGuards(FeatureFlagGuard('module.sales'))
@Roles('ADMIN', 'CASHIER')
export class SalesController {
  constructor(private readonly sales: SalesService) {}

  @Post()
  checkout(@Body() dto: CreateSaleDto, @CurrentUser() user: SessionUser): Promise<Sale> {
    return this.sales.checkout(dto, user);
  }

  @Get()
  list(): Promise<Sale[]> {
    return this.sales.list();
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<Sale> {
    return this.sales.findOne(id);
  }
}
