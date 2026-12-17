import { Controller, Get, UseGuards } from '@nestjs/common';
import type { AuditEntry } from '@licoreria/contracts/audit';
import { Roles } from '../../kernel/auth.guards';
import { FeatureFlagGuard } from '../../kernel/feature-flag.guard';
import { AuditService } from './audit.service';

@Controller('audit')
@UseGuards(FeatureFlagGuard('module.audit'))
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @Get()
  @Roles('ADMIN')
  list(): Promise<AuditEntry[]> {
    return this.audit.listRecent();
  }
}
