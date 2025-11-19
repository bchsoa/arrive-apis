import { ApiProperty } from '@nestjs/swagger';

export class DocusignTemplateResponse {
  @ApiProperty({
    description: 'DocuSign template ID',
    example: '0c5260b1-1278-4383-a707-b47d6a55a8f4',
  })
  templateId: string;

  @ApiProperty({
    description: 'Template name',
    example: 'Buyer Agency Agreement',
  })
  name: string;

  @ApiProperty({
    description: 'Template description',
    example: 'Standard buyer representation agreement',
  })
  description?: string;

  @ApiProperty({
    description: 'When the template was created',
    example: '2025-01-15T10:30:00Z',
  })
  created?: string;

  @ApiProperty({
    description: 'When the template was last modified',
    example: '2025-03-20T14:45:00Z',
  })
  lastModified?: string;

  @ApiProperty({
    description: 'Documents in the template',
  })
  documents?: unknown[];

  @ApiProperty({
    description: 'Recipients configured in the template',
  })
  recipients?: unknown[];

  @ApiProperty({
    description: 'Custom fields in the template',
  })
  customFields?: unknown[];
}

export class DocusignTemplateListResponse {
  @ApiProperty({
    description: 'Template ID',
    example: '0c5260b1-1278-4383-a707-b47d6a55a8f4',
  })
  templateId: string;

  @ApiProperty({
    description: 'Template name',
    example: 'Buyer Agency Agreement',
  })
  name: string;

  @ApiProperty({
    description: 'Template description',
  })
  description?: string;

  @ApiProperty({
    description: 'Creation date',
  })
  created?: string;

  @ApiProperty({
    description: 'Last modified date',
  })
  lastModified?: string;

  @ApiProperty({
    description: 'Whether template is shared',
  })
  shared?: string;

  @ApiProperty({
    description: 'Folder ID where template is stored',
  })
  folderId?: string;

  @ApiProperty({
    description: 'Folder name where template is stored',
  })
  folderName?: string;
}
