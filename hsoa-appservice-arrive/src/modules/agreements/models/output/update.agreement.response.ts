import { ApiProperty } from '@nestjs/swagger';
import { BuyerSummary } from '../buyer-summary.model';
import { DocumentSummary } from '../document-summary.model';

export class UpdateAgreementResponse {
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
