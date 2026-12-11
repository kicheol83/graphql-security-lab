import { Controller, Get, Header } from '@nestjs/common';
@Controller('fixture')
export class FixtureController {
  @Get('sample')
  @Header('Content-Type', 'text/plain; charset=utf-8')
  sample() { return 'LOCAL_FIXTURE_OK'; }
}
