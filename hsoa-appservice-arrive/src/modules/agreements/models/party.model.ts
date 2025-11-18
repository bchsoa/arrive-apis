import { ApiProperty } from '@nestjs/swagger';

export class Party {
  @ApiProperty({
    description: 'Unique identifier for the party',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  id: string;

  @ApiProperty({
    description: 'Party first name',
    example: 'Jane',
  })
  firstName: string;

  @ApiProperty({
    description: 'Party last name',
    example: 'Doe',
  })
  lastName: string;

  @ApiProperty({
    description: 'Party email address',
    example: 'jane.doe@example.com',
  })
  email: string;

  @ApiProperty({
    description: 'Party phone number',
    example: '+15035551234',
  })
  phone: string;

  @ApiProperty({
    description: 'Indicates if this is the primary party',
    example: true,
  })
  isPrimary: boolean;

  @ApiProperty({
    description: 'Type of party (e.g., BUYER, AGENT, SELLER)',
    example: 'BUYER',
  })
  partyType: string;

  @ApiProperty({
    description: 'License number for the party (applicable for agents)',
    example: 'LIC-12345',
  })
  license: string;

  @ApiProperty({
    description: 'Indicates if the party is verified',
    example: true,
    default: true,
  })
  verified: boolean = true;

  @ApiProperty({
    description: 'Indicates if the party is enabled',
    example: true,
    default: true,
  })
  enabled: boolean = true;

  @ApiProperty({
    description: 'ID of the user who created this party',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  createdBy: string;

  @ApiProperty({
    description: 'Timestamp when the party was created',
    example: '2025-01-01T00:00:00.000Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'ID of the user who last updated this party',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  updatedBy: string;

  @ApiProperty({
    description: 'Timestamp when the party was last updated',
    example: '2025-01-15T10:30:00.000Z',
  })
  updatedAt: Date;

  @ApiProperty({
    description: 'Timestamp when the party was deleted (soft delete)',
    example: '2025-02-01T00:00:00.000Z',
    required: false,
  })
  deletedAt?: Date;

  @ApiProperty({
    description: 'Indicates if the party is deleted',
    example: false,
    default: false,
  })
  deleted: boolean = false;
}
