import { ApiProperty } from '@nestjs/swagger';
import { DocumentStorage } from '../document-storage.model';

export class GetDocumentStorageResponse {
  @ApiProperty({
    description: 'The document storage object',
    type: DocumentStorage,
  })
  documentStorage!: DocumentStorage;
}
