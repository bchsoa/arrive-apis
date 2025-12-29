import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional } from 'class-validator';

export class CreateCompanyRequest {
  @ApiProperty({
    description: 'Company name',
  })
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    description: 'ID of the parent company',
  })
  @IsOptional()
  parentId?: string;

  @ApiProperty({
    description: 'Address line 1',
  })
  @IsOptional()
  address1?: string;

  @ApiProperty({
    description: 'Address line 2',
  })
  @IsOptional()
  address2?: string;

  @ApiProperty({
    description: 'City',
  })
  @IsOptional()
  city?: string;

  @ApiProperty({
    description: 'State',
  })
  @IsOptional()
  state?: string;

  @ApiProperty({
    description: 'Postal code',
  })
  @IsOptional()
  postalCode?: string;

  @ApiProperty({
    description: 'Whether or not the company is enabled',
  })
  @IsOptional()
  enabled?: boolean;
}
