import { ApiProperty } from '@nestjs/swagger';

export class Agent {
  @ApiProperty({
    description: 'Unique identifier for the agent',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  id: string;

  @ApiProperty({
    description: 'Agent first name',
    example: 'Jane',
  })
  firstName: string;

  @ApiProperty({
    description: 'Agent middle name',
    example: 'Marie',
    required: false,
  })
  middleName?: string;

  @ApiProperty({
    description: 'Agent last name',
    example: 'Smith',
  })
  lastName: string;

  @ApiProperty({
    description: 'Agent email address',
    example: 'jane.smith@realty.com',
  })
  email: string;

  @ApiProperty({
    description: 'Agent phone number',
    example: '+15035551234',
  })
  phone: string;

  @ApiProperty({
    description: 'Agent address line one',
    example: '123 Main St',
    required: false,
  })
  addressOne?: string;

  @ApiProperty({
    description: 'Agent address line two',
    example: 'Suite 200',
    required: false,
  })
  addressTwo?: string;

  @ApiProperty({
    description: 'Agent city',
    example: 'Portland',
    required: false,
  })
  city?: string;

  @ApiProperty({
    description: 'Agent state',
    example: 'Oregon',
    required: false,
  })
  state?: string;

  @ApiProperty({
    description: 'Agent postal code',
    example: '97201',
    required: false,
  })
  postalCode?: string;

  @ApiProperty({
    description: 'Additional notes about the agent',
    example: 'Licensed since 2010',
  })
  notes: string;
}
