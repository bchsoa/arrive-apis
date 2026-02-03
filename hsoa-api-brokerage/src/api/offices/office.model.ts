import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsEmail, IsOptional, IsBoolean } from 'class-validator';
import { Company } from '../companies/company.model';

export class Office {
  @ApiProperty({
    description: 'Unique identifier',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsNotEmpty()
  id: string;

  @ApiProperty({
    description: 'Office name',
    example: 'Eastgate Office',
  })
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    description: 'Company associated with the office',
  })
  @IsOptional()
  company?: Company;

  @ApiProperty({ description: 'Address line 1', required: true })
  @IsNotEmpty()
  address1: string;

  @ApiProperty({ description: 'Address line 2', required: false })
  @IsOptional()
  address2?: string;

  @ApiProperty({ description: 'City', required: true })
  @IsNotEmpty()
  city: string;

  @ApiProperty({ description: 'State', required: true })
  @IsNotEmpty()
  state: string;

  @ApiProperty({ description: 'Postal code', required: true })
  @IsNotEmpty()
  postalCode: string;

  @ApiProperty({
    description: 'Office phone number',
    example: '+15551234567',
  })
  @IsOptional()
  phone?: string;

  @ApiProperty({
    description: 'Office email address',
    example: 'office@hsoa.com',
  })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiProperty({
    description: 'Office Transaction Management System (TMS) email address',
    example: 'tms@hsoa.com',
  })
  @IsOptional()
  @IsEmail()
  tmsEmail?: string;

  @ApiProperty({
    description: 'Whether the office is enabled',
    example: false,
  })
  @IsNotEmpty()
  @IsBoolean()
  enabled: boolean = false;

  @ApiProperty({
    description: 'Creation timestamp',
    example: '2026-01-23T10:00:00.000Z',
  })
  @IsNotEmpty()
  createdAt: Date;

  @ApiProperty({
    description: 'Last updated timestamp',
    example: '2026-01-23T10:00:00.000Z',
  })
  @IsNotEmpty()
  updatedAt: Date;

  @ApiProperty({
    description: 'Deletion timestamp',
    example: '2026-01-23T10:00:00.000Z',
  })
  @IsOptional()
  deletedAt?: Date | undefined;

  @ApiProperty({
    description: 'Whether the office is deleted',
    example: false,
  })
  @IsNotEmpty()
  @IsBoolean()
  deleted: boolean = false;
}
