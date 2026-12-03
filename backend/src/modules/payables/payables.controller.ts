import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PeriodQueryDto } from '../../common/dto/period-query.dto';
import { PayablesService } from './payables.service';

@ApiTags('Payables')
@ApiBearerAuth()
@Controller('payables')
export class PayablesController {
  constructor(private readonly payablesService: PayablesService) {}

  @Get('cashflow')
  @ApiOperation({ summary: 'List open payables and receivables with totals and due statuses' })
  cashflow(@Query() query: PeriodQueryDto) {
    return this.payablesService.findCashflow(query);
  }

  @Get()
  @ApiOperation({ summary: 'List unified open payables (unpaid material entries and expenses)' })
  findAll() {
    return this.payablesService.findAll();
  }
}
