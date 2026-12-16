import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../kernel/prisma.service';

export interface AuditLogRow {
  id: string;
  username: string;
  action: string;
  entity: string;
  entityId: string;
  detail: unknown;
  createdAt: Date;
}

@Injectable()
export class AuditRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findRecent(limit: number): Promise<AuditLogRow[]> {
    const logs = await this.prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
      select: {
        id: true,
        action: true,
        entity: true,
        entityId: true,
        detail: true,
        createdAt: true,
        user: { select: { username: true } },
      },
    });
    return logs.map(({ user, ...log }) => ({ ...log, username: user.username }));
  }
}
