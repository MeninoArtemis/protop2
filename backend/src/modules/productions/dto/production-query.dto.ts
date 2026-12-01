import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { PeriodQueryDto } from '../../../common/dto/period-query.dto';

export class ProductionQueryDto extends PeriodQueryDto {
  @ApiPropertyOptional({ example: 'Line 1' })
  @IsOptional()
  @IsString()
  line?: string;

  @ApiPropertyOptional({ example: 'Cutting 01' })
  @IsOptional()
  @IsString()
  area?: string;
}
