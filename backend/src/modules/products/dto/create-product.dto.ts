import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateProductDto {
  @ApiProperty({ example: 'Trash Bag 50L' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiPropertyOptional({ example: 'pct', default: 'pct' })
  @IsOptional()
  @IsString()
  unit?: string;

  @ApiPropertyOptional({ example: 200, nullable: true })
  @IsOptional()
  @IsNumber()
  @Min(0)
  defaultGoal?: number | null;
}
