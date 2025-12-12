import { ApiProperty } from '@nestjs/swagger';

export class SubmitMortgageQuestionnaireResponse {
  @ApiProperty({
    description: 'Success message',
    example: 'Mortgage questionnaire submitted successfully',
  })
  message: string;

  @ApiProperty({
    description: 'Transaction ID',
    example: '5b3f4a01-2a9f-4635-9ac6-f79c62b68b93',
  })
  transactionId: string;

  @ApiProperty({
    description: 'Whether the transaction is now complete',
    example: true,
  })
  isTransactionComplete: boolean;

  @ApiProperty({
    description:
      'Whether the buyer is eligible for PHM (Preferred Home Mortgage) referral',
    example: true,
  })
  isPhmReferralEligible: boolean;
}
