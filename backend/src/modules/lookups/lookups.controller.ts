import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { LookupsService } from './lookups.service';

@ApiTags('Lookups')
@ApiBearerAuth()
@Controller('lookups')
export class LookupsController {
  constructor(private readonly lookupsService: LookupsService) {}

  @Get()
  @ApiOperation({ summary: 'Get unique sorted lookup lists for autocomplete inputs' })
  getAll() {
    return this.lookupsService.getAll();
  }
}
