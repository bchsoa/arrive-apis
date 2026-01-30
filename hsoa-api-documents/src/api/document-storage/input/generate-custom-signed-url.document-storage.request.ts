import { IsUUID, IsNumber } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class GenerateCustomSignedUrlDocumentStorageRequest {
  @ApiProperty({
    description: 'Document ID this storage record belongs to',
    example: 'uuid-1234',
  })
  @IsUUID()
  documentId: string;

  @ApiProperty({
    description: 'Time in seconds for signed url to be valid',
  })
  @IsNumber()
  expiresIn: number;
}
