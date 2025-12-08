import { ApiProperty } from '@nestjs/swagger';
import { EsignDocument } from '../esign-document.model';

export class GetEsignDocumentsResponse {
  @ApiProperty({
    description: 'Array of e-sign documents',
    type: [EsignDocument],
  })
  esignDocuments!: EsignDocument[];
}
