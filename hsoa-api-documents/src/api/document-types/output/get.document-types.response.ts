import { ApiProperty } from '@nestjs/swagger';
import { DocumentType } from '../document-type.model';

export class GetDocumentTypesResponse {
  @ApiProperty({
    description: 'Array of document types',
    type: [DocumentType],
  })
  documentTypes!: DocumentType[];
}
