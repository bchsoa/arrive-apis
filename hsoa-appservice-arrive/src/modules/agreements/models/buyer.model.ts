import { ApiProperty } from '@nestjs/swagger';

export class Buyer {
  @ApiProperty({
    description:
      'A Buyer is a Brokerage Party. This is the Unique identifier for the buyer',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  id: string;

  @ApiProperty({
    description: 'The User ID that represents an authenticated buyer',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  userId: string;

  @ApiProperty({
    description: 'Buyer first name',
    example: 'John',
  })
  firstName: string;

  @ApiProperty({
    description: 'Buyer middle name',
    example: 'Michael',
    required: false,
  })
  middleName?: string;

  @ApiProperty({
    description: 'Buyer last name',
    example: 'Doe',
  })
  lastName: string;

  @ApiProperty({
    description: 'Buyer email address',
    example: 'john.doe@example.com',
  })
  email: string;

  @ApiProperty({
    description: 'Buyer phone number',
    example: '+15035551234',
  })
  phone: string;

  @ApiProperty({
    description: 'Buyer address line one',
    example: '456 Oak Avenue',
    required: false,
  })
  addressOne?: string;

  @ApiProperty({
    description: 'Buyer address line two',
    example: 'Apt 5B',
    required: false,
  })
  addressTwo?: string;

  @ApiProperty({
    description: 'Buyer city',
    example: 'Wichita',
    required: false,
  })
  city?: string;

  @ApiProperty({
    description: 'Buyer state',
    example: 'Kansas',
    required: false,
  })
  state?: string;

  @ApiProperty({
    description: 'Buyer postal code',
    example: '67205',
    required: false,
  })
  postalCode?: string;

  @ApiProperty({
    description: 'List of co-buyers associated with this buyer',
    type: () => [Buyer],
    isArray: true,
  })
  coBuyers: Buyer[];

  @ApiProperty({
    description: 'Timestamp when the buyer signed the agreement',
    example: '2025-01-16T12:33:00.000Z',
    required: false,
  })
  signedAt?: Date;

  @ApiProperty({
    description: 'Whether the buyer has given TCPA consent',
    example: true,
    default: false,
  })
  tcpaConsentGiven: boolean;

  @ApiProperty({
    description: 'Whether or not the buyer TCPA has been handled',
  })
  tcpaConsentExists: boolean;
}
