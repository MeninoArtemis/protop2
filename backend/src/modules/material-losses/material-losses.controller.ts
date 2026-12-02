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
import { CreateMaterialLossDto } from './dto/create-material-loss.dto';
import { ListMaterialLossesQueryDto } from './dto/list-material-losses-query.dto';
import { UpdateMaterialLossDto } from './dto/update-material-loss.dto';
import { MaterialLossesService } from './material-losses.service';

@ApiTags('Material Losses')
@ApiBearerAuth()
@Controller('material-losses')
export class MaterialLossesController {
  constructor(private readonly materialLossesService: MaterialLossesService) {}

  @Get()
  @ApiOperation({ summary: 'List raw material losses (recyclable & definitive) with period cost summary' })
  findAll(@Query() query: ListMaterialLossesQueryDto) {
    return this.materialLossesService.findAll(query);
  }

  @Post()
  @ApiOperation({ summary: 'Register a raw material loss (validates available stock and freezes totalCost)' })
  create(@Body() dto: CreateMaterialLossDto, @CurrentUser() user: AuthenticatedUser) {
    return this.materialLossesService.create(dto, user.userId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a raw material loss (validates available stock)' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateMaterialLossDto) {
    return this.materialLossesService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a raw material loss' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.materialLossesService.remove(id);
  }
}
