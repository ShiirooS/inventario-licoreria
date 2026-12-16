import { CanActivate, Injectable, mixin, ServiceUnavailableException, Type } from '@nestjs/common';
import type { ModuleFlag } from '@licoreria/contracts/flags';
import { FlagsService } from './flags.service';

/** Usage: @UseGuards(FeatureFlagGuard('module.sales')) on the controller. */
export const FeatureFlagGuard = (flag: ModuleFlag): Type<CanActivate> => {
  @Injectable()
  class ModuleFlagGuard implements CanActivate {
    constructor(readonly flags: FlagsService) {}

    async canActivate(): Promise<boolean> {
      if (await this.flags.isOn(flag)) return true;
      throw new ServiceUnavailableException(`${flag} is turned off`);
    }
  }
  return mixin(ModuleFlagGuard);
};
