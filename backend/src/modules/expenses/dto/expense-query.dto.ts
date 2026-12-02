import { ApiPropertyOptional } from '@nestjs/swagger';
import { ExpenseKind } from '@prisma/client';
import { IsEnum, IsOptional } from 'class-validator';
import { PeriodQueryDto } from '../../../common/dto/period-query.dto';

export class ExpenseQueryDto extends PeriodQueryDto {
  @ApiPropertyOptional({ enum: ExpenseKind, example: ExpenseKind.OPERATIONAL })
  @IsOptional()
  @IsEnum(ExpenseKind)
  kind?: ExpenseKind;
}
