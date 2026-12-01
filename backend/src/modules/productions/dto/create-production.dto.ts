import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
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

export class CreateProductionDto {
  @ApiProperty({ example: '2026-12-01' })
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' })
  date!: string;

  @ApiProperty({ example: 'Line 1' })
  @IsString()
  @IsNotEmpty()
  line!: string;

  @ApiPropertyOptional({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @IsOptional()
  @IsUUID()
  productId?: string;

  @ApiProperty({ example: 'Trash Bag 50L' })
  @IsString()
  @IsNotEmpty()
  productName!: string;

  @ApiPropertyOptional({ example: 'pct', default: 'pct' })
  @IsOptional()
  @IsString()
  unit?: string;

  @ApiProperty({ example: 'Cutting 01' })
  @IsString()
  @IsNotEmpty()
  area!: string;

  @ApiProperty({ example: 250 })
  @IsNumber()
  @IsPositive()
  quantity!: number;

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
