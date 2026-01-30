import { IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class GenerateProviderSignedUrlForTokenDocumentStorageRequest {
  @ApiProperty({
    description: 'Token from custom signed url',
  })
  @IsString()
  token: string;
}
