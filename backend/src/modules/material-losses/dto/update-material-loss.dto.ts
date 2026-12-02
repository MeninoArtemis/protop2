import { ApiPropertyOptional } from '@nestjs/swagger';
import { LossKind } from '@prisma/client';
import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Matches,
} from 'class-validator';

export class UpdateMaterialLossDto {
  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' })
  date?: string;

  @ApiPropertyOptional({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @IsOptional()
  @IsUUID()
  materialId?: string;

  @ApiPropertyOptional({ example: 8 })
  @IsOptional()
  @IsNumber()
  @IsPositive()
  quantity?: number;

  @ApiPropertyOptional({ example: 'Cutting' })
  @IsOptional()
  @IsString()
  area?: string;

  @ApiPropertyOptional({ enum: LossKind })
  @IsOptional()
  @IsEnum(LossKind)
  kind?: LossKind;

  @ApiPropertyOptional({ example: 'Machine startup waste' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  reason?: string;
}
