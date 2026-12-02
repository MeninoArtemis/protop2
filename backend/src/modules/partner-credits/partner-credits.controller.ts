import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { PeriodQueryDto } from '../../common/dto/period-query.dto';
import { CreatePartnerCreditDto } from './dto/create-partner-credit.dto';
import { UpdatePartnerCreditDto } from './dto/update-partner-credit.dto';
import { PartnerCreditsService } from './partner-credits.service';

@ApiTags('Partner Credits')
@ApiBearerAuth()
@Controller('partner-credits')
export class PartnerCreditsController {
  constructor(private readonly partnerCreditsService: PartnerCreditsService) {}

  @Get()
  @ApiOperation({ summary: 'List partner credits with periodTotal and allTimeTotal' })
  findAll(@Query() query: PeriodQueryDto) {
    return this.partnerCreditsService.findAll(query);
  }

  @Post()
  @ApiOperation({ summary: 'Register a partner credit / capital injection' })
  create(@Body() dto: CreatePartnerCreditDto, @CurrentUser() user: AuthenticatedUser) {
    return this.partnerCreditsService.create(dto, user.userId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a partner credit' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdatePartnerCreditDto) {
    return this.partnerCreditsService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a partner credit' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.partnerCreditsService.remove(id);
  }
}
