import { Module } from '@nestjs/common';
import { KernelModule } from './kernel/kernel.module';
import { AuthModule } from './modules/auth/auth.module';
import { CatalogModule } from './modules/catalog/catalog.module';
import { InventoryModule } from './modules/inventory/inventory.module';
import { PurchasesModule } from './modules/purchases/purchases.module';
import { SalesModule } from './modules/sales/sales.module';
import { ReportsModule } from './modules/reports/reports.module';
import { AuditModule } from './modules/audit/audit.module';

@Module({
  imports: [
    KernelModule,
    AuthModule,
    CatalogModule,
    InventoryModule,
    PurchasesModule,
    SalesModule,
    ReportsModule,
    AuditModule,
  ],
})
export class AppModule {}
