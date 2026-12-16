import { Controller, Get } from '@nestjs/common';
import type { FlagMap } from '@licoreria/contracts/flags';
import { Public } from './auth.guards';
import { FlagsService } from './flags.service';

@Controller()
export class FlagsController {
  constructor(private readonly flags: FlagsService) {}

  @Public()
  @Get('health')
  health(): { status: 'ok' } {
    return { status: 'ok' };
  }

  @Get('flags')
  all(): Promise<FlagMap> {
    return this.flags.all();
  }
}
