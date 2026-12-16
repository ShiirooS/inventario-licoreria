import { Injectable, Logger } from '@nestjs/common';
import { GrowthBook, type FeatureDefinition } from '@growthbook/growthbook';
import { MODULE_FLAGS, type FlagMap, type ModuleFlag } from '@licoreria/contracts/flags';

const REFRESH_MS = 5_000;
type Features = Record<string, FeatureDefinition>;

/**
 * Kill switch per module. Order: FLAGS_OFF, then GrowthBook, then on.
 * A flag switched off for the environment disappears from the GrowthBook payload, so "missing" means off.
 */
@Injectable()
export class FlagsService {
  private readonly logger = new Logger(FlagsService.name);
  private features: Features | null = null;
  private fetchedAt = 0;

  async all(): Promise<FlagMap> {
    const features = await this.load();
    const forcedOff = new Set((process.env.FLAGS_OFF ?? '').split(',').map((flag) => flag.trim()));
    const growthbook = features ? new GrowthBook({ features }) : null;
    const entries = MODULE_FLAGS.map((flag) => [flag, !forcedOff.has(flag) && (growthbook?.isOn(flag) ?? true)]);
    return Object.fromEntries(entries) as FlagMap;
  }

  async isOn(flag: ModuleFlag): Promise<boolean> {
    return (await this.all())[flag];
  }

  private async load(): Promise<Features | null> {
    const { GROWTHBOOK_API_HOST: host, GROWTHBOOK_CLIENT_KEY: key } = process.env;
    if (!host || !key) return null;
    if (Date.now() - this.fetchedAt < REFRESH_MS) return this.features;
    this.fetchedAt = Date.now();
    try {
      const response = await fetch(`${host}/api/features/${key}`, { signal: AbortSignal.timeout(2_000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      this.features = ((await response.json()) as { features: Features }).features;
    } catch (error) {
      this.logger.warn(`GrowthBook unavailable, keeping last known flags: ${(error as Error).message}`);
    }
    return this.features;
  }
}
