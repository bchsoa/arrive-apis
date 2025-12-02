import { ApiProperty } from '@nestjs/swagger';
import { Document } from '../document.model';

export class GetDocumentsResponse {
  @ApiProperty({
    description: 'Array of documents',
    type: [Document],
  })
  documents!: Document[];
}
