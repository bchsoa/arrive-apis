import { ApiProperty } from '@nestjs/swagger';
import { DocumentTemplate } from '../document-template.model';

export class GetDocumentTemplatesResponse {
  @ApiProperty({
    description: 'Array of document templates',
    type: [DocumentTemplate],
  })
  documentTemplates!: DocumentTemplate[];
}
