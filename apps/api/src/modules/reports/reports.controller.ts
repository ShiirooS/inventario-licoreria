import { Controller, Get, UseGuards } from '@nestjs/common';
import type { ReportSummary } from '@licoreria/contracts/reports';
import { Roles } from '../../kernel/auth.guards';
import { FeatureFlagGuard } from '../../kernel/feature-flag.guard';
import { ReportsService } from './reports.service';

@Controller('reports')
@UseGuards(FeatureFlagGuard('module.reports'))
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get('summary')
  @Roles('ADMIN')
  summary(): Promise<ReportSummary> {
    return this.reports.summary();
  }
}
