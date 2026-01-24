import { ApiProperty } from '@nestjs/swagger';

export class CreateCommunicationConsentResponse {
  @ApiProperty({
    description: 'ID of the created communication consent',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  id: string;
}
