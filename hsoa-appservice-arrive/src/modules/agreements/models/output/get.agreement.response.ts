import { ApiProperty } from '@nestjs/swagger';
import { Buyer } from '../buyer.model';
import { Agent } from '../agent.model';
import { TransactionAgreement } from '../transaction-agreement.model';
import { TransactionDocument } from '../transaction-document.model';
import { MortgageAddendum } from '../mortgage-addendum.model';

export class GetAgreementResponse {
  @ApiProperty({
    description: 'Unique identifier for the transaction',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  transactionId: string;

  @ApiProperty({
    description: 'Buyer information',
    type: () => Buyer,
  })
  buyer: Buyer;

  @ApiProperty({
    description: 'Current buyer user id',
  })
  currentBuyerUserId: string;

  @ApiProperty({
    description: 'Agent information',
    type: () => Agent,
  })
  agent: Agent;

  @ApiProperty({
    description: 'List of transaction agreements',
    type: () => [TransactionAgreement],
    isArray: true,
  })
  agreements: TransactionAgreement[];

  @ApiProperty({
    description: 'List of transaction documents',
    type: () => [TransactionDocument],
    isArray: true,
  })
  documents: TransactionDocument[];

  @ApiProperty({
    description: 'DocuSign Envelope ID',
    example: 'abc123-def456-ghi789',
    required: false,
  })
  envelopeId?: string;

  @ApiProperty({
    description: 'Mortgage questionnaire responses',
    type: () => MortgageAddendum,
    required: false,
  })
  mortgageAddendum?: MortgageAddendum;
}
