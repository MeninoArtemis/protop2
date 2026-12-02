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
import { CreateMaterialConsumptionDto } from './dto/create-material-consumption.dto';
import { UpdateMaterialConsumptionDto } from './dto/update-material-consumption.dto';
import { MaterialConsumptionsService } from './material-consumptions.service';

@ApiTags('Material Consumptions')
@ApiBearerAuth()
@Controller('material-consumptions')
export class MaterialConsumptionsController {
  constructor(private readonly materialConsumptionsService: MaterialConsumptionsService) {}

  @Get()
  @ApiOperation({ summary: 'List raw material consumptions' })
  findAll(@Query() query: PeriodQueryDto) {
    return this.materialConsumptionsService.findAll(query);
  }

  @Post()
  @ApiOperation({ summary: 'Register raw material consumption (validates available stock and freezes totalCost)' })
  create(@Body() dto: CreateMaterialConsumptionDto, @CurrentUser() user: AuthenticatedUser) {
    return this.materialConsumptionsService.create(dto, user.userId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a material consumption (validates available stock)' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateMaterialConsumptionDto) {
    return this.materialConsumptionsService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a material consumption' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.materialConsumptionsService.remove(id);
  }
}
