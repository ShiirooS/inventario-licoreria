import type { StockItem } from './inventory';

export interface ReportSummary {
  salesTodayCents: number;
  salesTodayCount: number;
  /** Sum of quantityRemaining * unitCostCents over every lot. */
  inventoryValueCents: number;
  /** Last 30 days, best first, at most 5. */
  topProducts: { productId: string; productName: string; unitsSold: number; revenueCents: number }[];
  lowStock: StockItem[];
  /** Lots with stock that expire within 30 days. */
  expiringLots: { lotCode: string; productName: string; quantityRemaining: number; expiresAt: string }[];
  generatedAt: string;
}
