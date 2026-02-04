import { ApiProperty } from '@nestjs/swagger';
import { CompanyLicense } from './company-license.model';

export class Company {
  @ApiProperty({
    description: 'Unique identifier',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  id: string;

  @ApiProperty({
    description: 'Company name',
    example: 'Long Realty',
  })
  name: string;

  @ApiProperty({
    description: 'Parent company',
    required: false,
  })
  parent?: Company;

  @ApiProperty({
    description: 'Active license for the company',
    required: false,
  })
  activeLicense?: CompanyLicense;

  @ApiProperty({
    description: 'Address line 1',
    example: '123 Main St',
    required: false,
  })
  address1?: string;

  @ApiProperty({
    description: 'Address line 2',
    example: 'Suite 200',
    required: false,
  })
  address2?: string;

  @ApiProperty({
    description: 'City',
    example: 'Tucson',
    required: false,
  })
  city?: string;

  @ApiProperty({
    description: 'State',
    example: 'Arizona',
    required: false,
  })
  state?: string;

  @ApiProperty({
    description: 'Postal code',
    example: '85701',
    required: false,
  })
  postalCode?: string;

  @ApiProperty({
    description: 'Whether the company is enabled',
    example: true,
  })
  enabled: boolean = false;

  @ApiProperty({
    description: 'Creation timestamp',
    example: '2026-01-23T10:00:00.000Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Last updated timestamp',
    example: '2026-01-23T10:00:00.000Z',
  })
  updatedAt: Date;

  @ApiProperty({
    description: 'Deletion timestamp',
    example: '2026-01-23T10:00:00.000Z',
    required: false,
  })
  deletedAt?: Date | undefined;

  @ApiProperty({
    description: 'Whether the company is deleted',
    example: false,
  })
  deleted: boolean = false;
}
