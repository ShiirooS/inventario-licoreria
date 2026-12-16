import { Injectable } from '@nestjs/common';
import type { ReportSummary } from '@licoreria/contracts/reports';
import { RedisService } from '../../kernel/redis.service';
import { startOfPanamaDay } from './panama-day';
import { ReportsRepository } from './reports.repository';
import {
  inventoryValueCents,
  sortTopSelling,
  toExpiringLots,
  toLowStock,
  TOP_PRODUCTS_LIMIT,
} from './summary.mapper';

const SUMMARY_CACHE_KEY = 'reports:summary';
const SUMMARY_TTL_SECONDS = 60;
const DAY_MS = 86_400_000;
const WINDOW_DAYS = 30;

@Injectable()
export class ReportsService {
  constructor(
    private readonly reports: ReportsRepository,
    private readonly redis: RedisService,
  ) {}

  summary(now: Date = new Date()): Promise<ReportSummary> {
    return this.redis.cached(SUMMARY_CACHE_KEY, SUMMARY_TTL_SECONDS, () => this.buildSummary(now));
  }

  private async buildSummary(now: Date): Promise<ReportSummary> {
    const windowStart = new Date(now.getTime() - WINDOW_DAYS * DAY_MS);
    const windowEnd = new Date(now.getTime() + WINDOW_DAYS * DAY_MS);
    const [sales, stockLots, products, topSelling] = await Promise.all([
      this.reports.salesSince(startOfPanamaDay(now)),
      this.reports.findLotsInStock(),
      this.reports.findActiveProducts(),
      this.reports.findTopSelling(windowStart, TOP_PRODUCTS_LIMIT),
    ]);
    return {
      salesTodayCents: sales.totalCents,
      salesTodayCount: sales.count,
      inventoryValueCents: inventoryValueCents(stockLots),
      topProducts: sortTopSelling(topSelling).map(({ productId, productName, unitsSold, revenueCents }) => ({
        productId,
        productName,
        unitsSold,
        revenueCents,
      })),
      lowStock: toLowStock(products),
      expiringLots: toExpiringLots(stockLots, now, windowEnd),
      generatedAt: now.toISOString(),
    };
  }
}
