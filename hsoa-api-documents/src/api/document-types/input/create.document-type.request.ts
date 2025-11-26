import { IsString, IsOptional, IsBoolean } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { BusinessType } from '../../business-type.enum';

export class CreateDocumentTypeRequest {
  @ApiProperty({
    description: 'Unique code identifier for this document type',
    example: 'LEASE_AGREEMENT',
  })
  @IsString()
  documentTypeCode!: string;

  @ApiProperty({
    description: 'Human-readable name for this document type',
    example: 'Lease Agreement',
  })
  @IsString()
  documentTypeName!: string;

  @ApiProperty({
    description: 'Description of what this document type is used for',
    example:
      'A legal agreement between landlord and tenant for property rental',
  })
  @IsString()
  documentTypeDescription!: string;

  @ApiProperty({
    description: 'Business type this document applies to',
    enum: BusinessType,
    example: BusinessType.BROKERAGE,
  })
  @IsString()
  businessType!: BusinessType;

  @ApiProperty({
    description:
      'Whether multiple documents of this type are allowed per transaction',
    example: false,
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  multipleAllowed?: boolean;

  @ApiProperty({
    description: 'Whether this document type is visible to clients',
    example: true,
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  clientVisible?: boolean;

  @ApiProperty({
    description:
      'Whether electronic signatures are enabled for this document type',
    example: true,
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  eSignEnabled?: boolean;

  @ApiProperty({
    description: 'User who created this document type',
    example: 'admin@example.com',
    required: false,
  })
  @IsString()
  @IsOptional()
  createdBy?: string;

  @ApiProperty({
    description: 'Whether this document type is enabled/active',
    example: true,
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  enabled?: boolean;
}
