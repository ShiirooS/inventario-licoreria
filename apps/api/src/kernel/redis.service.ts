import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);

  /** Raw client: errors propagate. Use it for refresh tokens, where a silent failure would be unsafe. */
  readonly client = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379', {
    lazyConnect: true,
    maxRetriesPerRequest: 1,
  });

  constructor() {
    this.client.on('error', (error) => this.logger.warn(`Redis: ${error.message}`));
  }

  /** Read-through cache. If Redis is down the value is computed, never failed. */
  async cached<T>(key: string, ttlSeconds: number, load: () => Promise<T>): Promise<T> {
    const hit = await this.client.get(`cache:${key}`).catch(() => null);
    if (hit !== null) return JSON.parse(hit) as T;
    const value = await load();
    await this.client.set(`cache:${key}`, JSON.stringify(value), 'EX', ttlSeconds).catch(() => null);
    return value;
  }

  /** Drops every cached key under a prefix, e.g. invalidate('catalog:'). */
  async invalidate(prefix: string): Promise<void> {
    try {
      let cursor = '0';
      do {
        const [next, keys] = await this.client.scan(cursor, 'MATCH', `cache:${prefix}*`, 'COUNT', 100);
        cursor = next;
        if (keys.length > 0) await this.client.del(...keys);
      } while (cursor !== '0');
    } catch {
      this.logger.warn(`Could not invalidate ${prefix}; entries expire by TTL`);
    }
  }

  onModuleDestroy(): void {
    this.client.disconnect();
  }
}
