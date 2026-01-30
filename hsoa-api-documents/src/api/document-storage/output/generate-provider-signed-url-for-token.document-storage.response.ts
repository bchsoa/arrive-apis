import { ApiProperty } from '@nestjs/swagger';

export class GenerateProviderSignedUrlForTokenDocumentStorageResponse {
  @ApiProperty({
    description: 'The signed url for the document',
  })
  signedUrl: string;
}
