import { ApiProperty } from '@nestjs/swagger';

export class GenerateCustomSignedUrlDocumentStorageResponse {
  @ApiProperty({
    description: 'The signed url for the document',
  })
  signedUrl: string;
}
