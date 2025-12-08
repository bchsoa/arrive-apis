import { ApiProperty } from '@nestjs/swagger';
import { Document } from '../document.model';

export class GetDocumentResponse {
  @ApiProperty({
    description: 'The document object',
    type: Document,
  })
  document!: Document;
}
