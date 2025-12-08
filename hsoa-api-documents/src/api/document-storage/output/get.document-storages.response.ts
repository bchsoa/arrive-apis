import { ApiProperty } from '@nestjs/swagger';
import { DocumentStorage } from '../document-storage.model';

export class GetDocumentStoragesResponse {
  @ApiProperty({
    description: 'Array of document storages',
    type: [DocumentStorage],
  })
  documentStorages!: DocumentStorage[];
}
