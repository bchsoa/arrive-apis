import { ApiProperty } from '@nestjs/swagger';
import { EsignDocument } from '../esign-document.model';

export class GetEsignDocumentResponse {
  @ApiProperty({
    description: 'The e-sign document object',
    type: EsignDocument,
  })
  esignDocument!: EsignDocument;
}
