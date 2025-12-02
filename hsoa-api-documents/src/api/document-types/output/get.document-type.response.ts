import { ApiProperty } from '@nestjs/swagger';
import { DocumentType } from '../document-type.model';

export class GetDocumentTypeResponse {
  @ApiProperty({
    description: 'The document type object',
    type: DocumentType,
  })
  documentType!: DocumentType;
}
