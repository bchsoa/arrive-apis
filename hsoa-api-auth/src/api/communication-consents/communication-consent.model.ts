import { ApiProperty } from '@nestjs/swagger';

export class CommunicationConsent {
  @ApiProperty({
    description: 'Unique identifier',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  id: string;

  @ApiProperty({
    description: 'User ID associated with the consent',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  userId: string;

  @ApiProperty({
    description: 'Phone number for TCPA consent',
    example: '+15551234567',
  })
  phone: string;

  @ApiProperty({
    description: 'Whether TCPA consent was given',
    example: true,
  })
  tcpaConsentGiven: boolean;

  @ApiProperty({
    description: 'Creation timestamp',
    example: '2026-01-23T10:00:00.000Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Last update timestamp',
    example: '2026-01-23T10:00:00.000Z',
  })
  updatedAt: Date;
}
