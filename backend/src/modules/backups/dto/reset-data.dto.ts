import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class ResetDataDto {
  @ApiProperty({ example: 'RESET_ALL_DATA' })
  @IsString()
  @IsNotEmpty()
  confirm!: string;
}
