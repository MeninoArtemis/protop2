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
import { CreateSaleDto } from './dto/create-sale.dto';
import { UpdateSaleDto } from './dto/update-sale.dto';
import { SalesService } from './sales.service';

@ApiTags('Sales')
@ApiBearerAuth()
@Controller('sales')
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Get()
  @ApiOperation({ summary: 'List sales and receivables' })
  findAll(@Query() query: PeriodQueryDto) {
    return this.salesService.findAll(query);
  }

  @Post()
  @ApiOperation({ summary: 'Register a sale (validates discount against gross total)' })
  create(@Body() dto: CreateSaleDto, @CurrentUser() user: AuthenticatedUser) {
    return this.salesService.create(dto, user.userId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a sale (validates discount against gross total)' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateSaleDto) {
    return this.salesService.update(id, dto);
  }

  @Patch(':id/toggle-paid')
  @ApiOperation({ summary: 'Toggle payment status of a sale (clears dueDate when paid)' })
  togglePaid(@Param('id', ParseUUIDPipe) id: string) {
    return this.salesService.togglePaid(id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a sale' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.salesService.remove(id);
  }
}
