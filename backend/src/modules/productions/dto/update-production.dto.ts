import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Matches,
  Min,
} from 'class-validator';

export class UpdateProductionDto {
  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' })
  date?: string;

  @ApiPropertyOptional({ example: 'Line 2' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  line?: string;

  @ApiPropertyOptional({ example: '550e8400-e29b-41d4-a716-446655440000', nullable: true })
  @IsOptional()
  @IsUUID()
  productId?: string | null;

  @ApiPropertyOptional({ example: 'Trash Bag 50L' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  productName?: string;

  @ApiPropertyOptional({ example: 'pct' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  unit?: string;

  @ApiPropertyOptional({ example: 'Cutting 01' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  area?: string;

  @ApiPropertyOptional({ example: 260 })
  @IsOptional()
  @IsNumber()
  @IsPositive()
  quantity?: number;

  @ApiPropertyOptional({ example: 200, nullable: true })
  @IsOptional()
  @IsNumber()
  @Min(0)
  goal?: number | null;

  @ApiPropertyOptional({ example: 'Shift A', nullable: true })
  @IsOptional()
  @IsString()
  notes?: string | null;
}
