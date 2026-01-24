import { IsBoolean, IsString, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateCommunicationConsentRequest {
  @ApiProperty({
    description: 'User ID associated with the consent',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  userId: string;

  @ApiProperty({
    description: 'Phone number for TCPA consent',
    example: '+15551234567',
  })
  @IsString()
  phone: string;

  @ApiProperty({
    description: 'Whether TCPA consent was given',
    example: true,
  })
  @IsBoolean()
  tcpaConsentGiven: boolean;
}
