import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PayablesService } from './payables.service';

@ApiTags('Payables')
@ApiBearerAuth()
@Controller('payables')
export class PayablesController {
  constructor(private readonly payablesService: PayablesService) {}

  @Get()
  @ApiOperation({ summary: 'List unified open payables (unpaid material entries and expenses)' })
  findAll() {
    return this.payablesService.findAll();
  }
}
