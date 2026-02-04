import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { Company } from './company.model';

export class CompanyLicense {
  @ApiProperty({
    description: 'Unique identifier',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsNotEmpty()
  @IsUUID()
  id: string;

  @ApiProperty({
    description: 'License number',
    example: 'BR123456789',
  })
  @IsNotEmpty()
  @IsString()
  licenseNumber: string;

  @ApiProperty({
    description: 'State where the license is issued',
    example: 'Kansas',
  })
  @IsNotEmpty()
  @IsString()
  licenseState: string;

  @ApiProperty({
    description: 'The name of the license',
    example: 'My License',
    nullable: true,
  })
  @IsOptional()
  @IsString()
  licenseName?: string | null;

  @ApiProperty({
    description: 'The description of the license',
    example: 'This license is awesome',
    required: false,
  })
  @IsOptional()
  @IsString()
  licenseDescription?: string | null;

  @ApiProperty({
    description: 'Whether the license is currently active',
    example: true,
  })
  @IsNotEmpty()
  @IsBoolean()
  active: boolean = true;

  @ApiProperty({
    description: 'Date when the license was deactivated',
    example: '2026-01-23T10:00:00.000Z',
    required: false,
  })
  @IsOptional()
  deactivatedAt?: Date;

  @ApiProperty({
    description: 'User ID who deactivated the license',
    example: '123e4567-e89b-12d3-a456-426614174000',
    required: false,
  })
  @IsOptional()
  @IsUUID()
  deactivatedBy?: string;

  @ApiProperty({
    description: 'Company associated with the license',
  })
  @IsOptional()
  company?: Company;

  @ApiProperty({
    description: 'User ID who created the record',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsNotEmpty()
  @IsString()
  createdBy: string;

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
    required: false,
  })
  @IsOptional()
  deletedAt?: Date;

  @ApiProperty({
    description: 'Whether the license record is deleted',
    example: false,
  })
  @IsNotEmpty()
  @IsBoolean()
  deleted: boolean = false;
}
