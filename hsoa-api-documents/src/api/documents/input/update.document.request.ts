import {
  IsString,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsJSON,
  IsUUID,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { BusinessType } from '../../business-type.enum';

export class UpdateDocumentRequest {
  @ApiProperty({
    description: 'Name of the document',
    example: 'Buyer Agency Agreement',
  })
  @IsString()
  documentName!: string;

  @ApiProperty({
    description: 'GUID Document type code',
    example: 'uuid-1234',
  })
  @IsString()
  documentTypeCode!: string;

  @ApiProperty({
    description:
      'Current status of the document (DRAFT, SENT, SIGNED, EXECUTED, etc.)',
    example: 'DRAFT',
  })
  @IsString()
  status!: string;

  @ApiProperty({
    description: 'Number of pages in the document',
    example: 5,
    required: false,
  })
  @IsNumber()
  @IsOptional()
  documentPages?: number;

  @ApiProperty({
    description: 'JSON string containing document data/variables',
    example: '{"buyer": "John Smith", "agent": "Jane Doe", "amount": "2500"}',
    required: false,
  })
  @IsJSON()
  @IsOptional()
  docDataJson?: string;

  @ApiProperty({
    description: 'Version number of this document',
    example: 1,
    required: false,
  })
  @IsNumber()
  @IsOptional()
  versionNumber?: number;

  @ApiProperty({
    description: 'Whether this document is hidden from view',
    example: false,
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  hidden?: boolean;
}
