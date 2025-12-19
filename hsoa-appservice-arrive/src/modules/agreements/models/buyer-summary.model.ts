import { ApiProperty } from '@nestjs/swagger';

export class BuyerSummary {
  @ApiProperty({
    description: 'Party ID (UUID) for this buyer',
    example: '5b3f4a01-2a9f-4635-9ac6-f79c62b68b93',
  })
  partyId: string;

  @ApiProperty({
    description: 'Buyer email address',
    example: 'john.doe@example.com',
  })
  email: string;

  @ApiProperty({
    description: 'Buyer phone number',
    example: '+15035551234',
    required: false,
  })
  phone?: string;

  @ApiProperty({
    description: 'Buyer first name',
    example: 'John',
  })
  firstName: string;

  @ApiProperty({
    description: 'Buyer last name',
    example: 'Doe',
  })
  lastName: string;

  @ApiProperty({
    description: 'Whether this is the primary buyer',
    example: true,
  })
  isPrimary: boolean;

  @ApiProperty({
    description:
      'Pre-computed hashed ID for this buyer (partyId + transactionId)',
    example: 'YnV5ZXJJZD...',
  })
  hashedId: string;
}
