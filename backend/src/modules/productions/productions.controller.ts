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
import { CreateProductionDto } from './dto/create-production.dto';
import { ProductionQueryDto } from './dto/production-query.dto';
import { UpdateProductionDto } from './dto/update-production.dto';
import { ProductionsService } from './productions.service';

@ApiTags('Productions')
@ApiBearerAuth()
@Controller('productions')
export class ProductionsController {
  constructor(private readonly productionsService: ProductionsService) {}

  @Get()
  @ApiOperation({ summary: 'List industrial production records' })
  findAll(@Query() query: ProductionQueryDto) {
    return this.productionsService.findAll(query);
  }

  @Get('finished-stock')
  @ApiOperation({ summary: 'Get finished product stock balances (produced minus sold)' })
  getFinishedStock() {
    return this.productionsService.getFinishedStock();
  }

  @Get('unit-costs')
  @ApiOperation({ summary: 'Get raw material cost per produced unit grouped by production area' })
  getUnitCosts(@Query() query: PeriodQueryDto) {
    return this.productionsService.getUnitCosts(query);
  }

  @Post()
  @ApiOperation({ summary: 'Register a production batch' })
  create(@Body() dto: CreateProductionDto, @CurrentUser() user: AuthenticatedUser) {
    return this.productionsService.create(dto, user.userId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a production batch' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateProductionDto) {
    return this.productionsService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a production batch' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.productionsService.remove(id);
  }
}
