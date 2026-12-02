import { ApiPropertyOptional } from '@nestjs/swagger';
import { LossKind } from '@prisma/client';
import { IsEnum, IsOptional } from 'class-validator';
import { PeriodQueryDto } from '../../../common/dto/period-query.dto';

export class ListMaterialLossesQueryDto extends PeriodQueryDto {
  @ApiPropertyOptional({ enum: LossKind })
  @IsOptional()
  @IsEnum(LossKind)
  kind?: LossKind;
}
