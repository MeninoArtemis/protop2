import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsNumber, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { MATERIAL_UNITS } from '../material-units';

export class CreateMaterialDto {
  @ApiProperty({ example: 'Recycled LDPE' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  name!: string;

  @ApiPropertyOptional({ example: 'Raw Material' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  category?: string | null;

  @ApiPropertyOptional({ example: 'kg', default: 'kg', enum: MATERIAL_UNITS })
  @IsOptional()
  @IsString()
  @IsIn(MATERIAL_UNITS)
  unit?: string;

  @ApiPropertyOptional({ example: 25, default: 0, minimum: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  minStock?: number;

  @ApiPropertyOptional({ example: 'EcoPlast' })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  supplier?: string | null;
}
