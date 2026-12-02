import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ExpenseKind } from '@prisma/client';
import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Matches,
} from 'class-validator';

export class CreateExpenseDto {
  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' })
  date?: string;

  @ApiProperty({ enum: ExpenseKind, example: ExpenseKind.OPERATIONAL })
  @IsEnum(ExpenseKind)
  kind!: ExpenseKind;

  @ApiProperty({ example: 'Energy' })
  @IsString()
  @IsNotEmpty()
  category!: string;

  @ApiProperty({ example: 'Monthly electricity bill' })
  @IsString()
  @IsNotEmpty()
  description!: string;

  @ApiProperty({ example: 1250.5 })
  @IsNumber()
  @IsPositive()
  amount!: number;

  @ApiPropertyOptional({ example: true, default: true })
  @IsOptional()
  @IsBoolean()
  isPaid?: boolean;

  @ApiPropertyOptional({ example: '2026-12-15', nullable: true })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'dueDate must be YYYY-MM-DD' })
  dueDate?: string | null;
}
