import {
  IsString,
  IsOptional,
  IsBoolean,
  IsNumber,
  IsUrl,
  IsJSON,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { ProviderCode } from '../../provider-code.enum';
import { DocumentTypeCode } from '../document-type-code.enum';

export class CreateDocumentTemplateRequest {
  @ApiProperty({
    description: 'Template ID code',
    example: 'uuid-1234',
  })
  @IsString()
  templateCode!: string;

  @ApiProperty({
    description: 'Human-readable name for this template',
    example: 'Buyer Agency Agreement Template',
  })
  @IsString()
  templateName!: string;

  @ApiProperty({
    description: 'Type of document this template is for',
    enum: DocumentTypeCode,
    example: DocumentTypeCode.BUYER_AGENCY_AGREEMENT,
  })
  @IsString()
  documentTypeCode!: DocumentTypeCode;

  @ApiProperty({
    description: 'Provider code for the template (e.g., DOCUSIGN)',
    enum: ProviderCode,
    example: ProviderCode.DOCUSIGN,
  })
  @IsString()
  templateProviderCode!: ProviderCode;

  @ApiProperty({
    description: 'Format of the template (PDF, DOCX, HTML, etc.)',
    example: 'PDF',
  })
  @IsOptional()
  templateFormat?: string;

  @ApiProperty({
    description: 'Version number of this template',
    example: 1,
  })
  @IsNumber()
  templateVersion!: number;

  @ApiProperty({
    description: 'URL where the template file is stored',
    example: 'https://storage.example.com/templates/lease-agreement-v1.pdf',
  })
  @IsUrl()
  @IsOptional()
  templateUrl?: string;

  @ApiProperty({
    description: 'Plain text content of the template',
    example:
      'This is a buyer agency agreement agreement between {{buyer}} and {{agent}}...',
    required: false,
  })
  @IsString()
  @IsOptional()
  contentText?: string;

  @ApiProperty({
    description: 'JSON string containing template variables and their metadata',
    example:
      '{"lessor": {"type": "string", "required": true}, "lessee": {"type": "string", "required": true}}',
    required: false,
  })
  @IsJSON()
  @IsOptional()
  variablesJson?: string;

  @ApiProperty({
    description: 'User who created this template',
    example: 'admin@example.com',
    required: false,
  })
  @IsString()
  createdBy!: string;

  @ApiProperty({
    description: 'Whether this template is enabled/active',
    example: true,
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  enabled?: boolean;
}
