import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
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

export class CreateMaterialLossDto {
  @ApiProperty({ example: '2026-12-01' })
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' })
  date!: string;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @IsUUID()
  materialId!: string;

  @ApiProperty({ example: 10 })
  @IsNumber()
  @IsPositive()
  quantity!: number;

  @ApiPropertyOptional({ example: 'Cutting', default: 'Production' })
  @IsOptional()
  @IsString()
  area?: string;

  @ApiPropertyOptional({ enum: LossKind, default: LossKind.RECYCLABLE })
  @IsOptional()
  @IsEnum(LossKind)
  kind?: LossKind;

  @ApiProperty({ example: 'Edge trimmings' })
  @IsString()
  @IsNotEmpty()
  reason!: string;
}
