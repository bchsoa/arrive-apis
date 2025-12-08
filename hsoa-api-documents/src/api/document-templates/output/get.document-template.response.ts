import { ApiProperty } from '@nestjs/swagger';
import { DocumentTemplate } from '../document-template.model';

export class GetDocumentTemplateResponse {
  @ApiProperty({
    description: 'The document template object',
    type: DocumentTemplate,
  })
  documentTemplate!: DocumentTemplate;
}
