import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty } from 'class-validator';

export class CreateCompanyRequest {
  @ApiProperty({
    description: 'Company name',
  })
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    description: 'ID of the parent company',
  })
  parentId?: string;

  @ApiProperty({
    description: 'Company address',
  })
  address?: string;

  @ApiProperty({
    description: 'Whether or not the company is enabled',
  })
  enabled?: boolean;
}
