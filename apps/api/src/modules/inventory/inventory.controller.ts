import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import type { SessionUser } from '@licoreria/contracts/auth';
import type { StockItem, StockMovement } from '@licoreria/contracts/inventory';
import { CurrentUser, Roles } from '../../kernel/auth.guards';
import { FeatureFlagGuard } from '../../kernel/feature-flag.guard';
import { CreateAdjustmentDto, MovementsQueryDto, StockQueryDto } from './inventory.dto';
import { InventoryService } from './inventory.service';

@Controller('inventory')
@UseGuards(FeatureFlagGuard('module.inventory'))
export class InventoryController {
  constructor(private readonly inventory: InventoryService) {}

  @Get('stock')
  stock(@Query() query: StockQueryDto): Promise<StockItem[]> {
    return this.inventory.stock(query.lowOnly);
  }

  @Get('movements')
  @Roles('ADMIN', 'WAREHOUSE')
  movements(@Query() query: MovementsQueryDto): Promise<StockMovement[]> {
    return this.inventory.movements(query.productId);
  }

  @Post('adjustments')
  @Roles('ADMIN', 'WAREHOUSE')
  adjust(@Body() dto: CreateAdjustmentDto, @CurrentUser() user: SessionUser): Promise<StockItem> {
    return this.inventory.adjust(dto, user);
  }
}
