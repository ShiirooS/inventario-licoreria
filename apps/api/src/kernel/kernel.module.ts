import { Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { JwtAuthGuard, RolesGuard } from './auth.guards';
import { FlagsController } from './flags.controller';
import { FlagsService } from './flags.service';
import { PrismaService } from './prisma.service';
import { RedisService } from './redis.service';
import { StockLedgerService } from './stock-ledger.service';

const jwtSecret = (): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is required');
  return secret;
};

@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      useFactory: () => ({
        secret: jwtSecret(),
        signOptions: { expiresIn: Number(process.env.ACCESS_TOKEN_TTL_SECONDS ?? 900) },
      }),
    }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 300 }]),
  ],
  controllers: [FlagsController],
  providers: [
    PrismaService,
    RedisService,
    FlagsService,
    StockLedgerService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
  exports: [JwtModule, PrismaService, RedisService, FlagsService, StockLedgerService],
})
export class KernelModule {}
