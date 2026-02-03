import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsNotEmpty } from 'class-validator';

export class DeletePartiesRequest {
  @ApiProperty({ description: `Array of party ID's to delete` })
  @IsNotEmpty()
  @IsArray()
  ids: string[];
}
