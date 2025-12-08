import { ApiProperty } from '@nestjs/swagger';

export class CreateDocumentStorageResponse {
  @ApiProperty({
    description: 'The ID of the created document storage',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  id!: string;
}
