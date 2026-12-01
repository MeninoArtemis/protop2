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
import { CreateMaterialEntryDto } from './dto/create-material-entry.dto';
import { UpdateMaterialEntryDto } from './dto/update-material-entry.dto';
import { MaterialEntriesService } from './material-entries.service';

@ApiTags('Material Entries')
@ApiBearerAuth()
@Controller('material-entries')
export class MaterialEntriesController {
  constructor(private readonly materialEntriesService: MaterialEntriesService) {}

  @Get()
  @ApiOperation({ summary: 'List raw material purchase entries' })
  findAll(@Query() query: PeriodQueryDto) {
    return this.materialEntriesService.findAll(query);
  }

  @Post()
  @ApiOperation({ summary: 'Register a raw material purchase entry' })
  create(@Body() dto: CreateMaterialEntryDto, @CurrentUser() user: AuthenticatedUser) {
    return this.materialEntriesService.create(dto, user.userId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a raw material purchase entry (blocks negative stock)' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateMaterialEntryDto) {
    return this.materialEntriesService.update(id, dto);
  }

  @Patch(':id/toggle-paid')
  @ApiOperation({ summary: 'Toggle payment status of a material entry (clears dueDate when paid)' })
  togglePaid(@Param('id', ParseUUIDPipe) id: string) {
    return this.materialEntriesService.togglePaid(id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a material purchase entry (blocks negative stock)' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.materialEntriesService.remove(id);
  }
}
