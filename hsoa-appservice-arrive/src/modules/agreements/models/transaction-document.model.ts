import { ApiProperty } from '@nestjs/swagger';

export class TransactionDocument {
  @ApiProperty({
    description: 'Unique identifier for the document',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  id: string;

  @ApiProperty({
    description: 'Name of the document',
    example: 'Purchase_Agreement.pdf',
  })
  documentName: string;

  @ApiProperty({
    description: 'Number of pages in the document',
    example: 3,
    required: false,
  })
  pageCount?: number;
}
