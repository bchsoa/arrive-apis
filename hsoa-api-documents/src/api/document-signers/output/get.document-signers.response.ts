import { ApiProperty } from '@nestjs/swagger';
import { DocumentSigner } from '../document-signer.model';

export class GetDocumentSignersResponse {
  @ApiProperty({
    description: 'Array of document signers',
    type: [DocumentSigner],
  })
  documentSigners!: DocumentSigner[];
}
