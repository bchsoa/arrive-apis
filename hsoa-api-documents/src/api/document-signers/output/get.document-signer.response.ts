import { ApiProperty } from '@nestjs/swagger';
import { DocumentSigner } from '../document-signer.model';

export class GetDocumentSignerResponse {
  @ApiProperty({
    description: 'The document signer object',
    type: DocumentSigner,
  })
  documentSigner!: DocumentSigner;
}
