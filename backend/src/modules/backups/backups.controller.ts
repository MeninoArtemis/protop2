import { Body, Controller, Get, Header, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { BackupsService } from './backups.service';
import { ResetDataDto } from './dto/reset-data.dto';

@ApiTags('Backups')
@ApiBearerAuth()
@Controller('backups')
export class BackupsController {
  constructor(private readonly backupsService: BackupsService) {}

  @Get('export-json')
  @ApiOperation({ summary: 'Export complete operational snapshot as v2 English JSON' })
  exportJson() {
    return this.backupsService.exportJson();
  }

  @Post('import-json')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Import operational snapshot (supports both v2 English JSON and legacy v1 banco-fabrica.json)',
  })
  importJson(@Body() payload: Record<string, unknown>, @CurrentUser() user: AuthenticatedUser) {
    return this.backupsService.importJson(payload, user.userId);
  }

  @Get('export-csv')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="factory-backup.csv"')
  @ApiOperation({ summary: 'Export operational records as UTF-8 BOM semicolon-separated CSV' })
  exportCsv() {
    return this.backupsService.exportCsv();
  }

  @Post('reset')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Reset all 9 operational tables (preserves users and active sessions)',
  })
  reset(@Body() dto: ResetDataDto) {
    return this.backupsService.reset(dto);
  }
}
