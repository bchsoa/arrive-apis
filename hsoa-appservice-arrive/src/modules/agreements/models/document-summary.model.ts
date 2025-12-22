import { ApiProperty } from '@nestjs/swagger';

export class DocumentSummary {
  @ApiProperty({
    description: 'DocuSign Document ID',
    example: '1',
  })
  documentId: string;

  @ApiProperty({
    description: 'Document name',
    example: 'Buyer Agency Agreement',
  })
  name: string;

  @ApiProperty({
    description: 'Number of pages in the document',
    example: 3,
  })
  pageCount: number;
}
