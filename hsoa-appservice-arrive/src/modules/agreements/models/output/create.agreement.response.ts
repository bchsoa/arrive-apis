import { ApiProperty } from '@nestjs/swagger';

export class DocumentSummary {
  @ApiProperty({
    description: 'DocuSign Document ID',
    example: '1',
  })
  documentId: string;

  @ApiProperty({
    description: 'Document name',
    example: 'Buyer Agency Agreement',
  })
  name: string;

  @ApiProperty({
    description: 'Number of pages in the document',
    example: 3,
  })
  pageCount: number;
}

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

export class CreateAgreementResponse {
  @ApiProperty({
    description: 'Transaction UUID for use in signing operations',
    example: '5b3f4a01-2a9f-4635-9ac6-f79c62b68b93',
  })
  transactionId: string;

  @ApiProperty({
    description:
      'All buyers (primary + co-buyers) with their party IDs and hashed IDs',
    type: [BuyerSummary],
    isArray: true,
  })
  buyers: BuyerSummary[];

  @ApiProperty({
    description: 'DocuSign Envelope ID for this agreement',
    example: 'abc123-def456-ghi789',
    required: false,
  })
  envelopeId?: string;

  @ApiProperty({
    description: 'Documents in the envelope with metadata',
    type: [DocumentSummary],
    isArray: true,
    required: false,
  })
  documents?: DocumentSummary[];
}
