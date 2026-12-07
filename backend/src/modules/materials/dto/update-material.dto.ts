import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { MATERIAL_UNITS } from '../material-units';

export class UpdateMaterialDto {
  @ApiPropertyOptional({ example: 'Recycled LDPE Premium' })
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  name?: string;

  @ApiPropertyOptional({ example: 'Raw Material' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  category?: string | null;

  @ApiPropertyOptional({ example: 'kg', enum: MATERIAL_UNITS })
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @IsIn(MATERIAL_UNITS)
  unit?: string;

  @ApiPropertyOptional({ example: 50, minimum: 0 })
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
