import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PeriodQueryDto } from '../../common/dto/period-query.dto';
import { DashboardService } from './dashboard.service';

@ApiTags('Dashboard')
@ApiBearerAuth()
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('summary')
  @ApiOperation({ summary: 'Get consolidated financial/industrial KPIs, alerts, and top 6 rankings' })
  getSummary(@Query() query: PeriodQueryDto) {
    return this.dashboardService.getSummary(query);
  }
}
