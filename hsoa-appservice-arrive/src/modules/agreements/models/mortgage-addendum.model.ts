import { ApiProperty } from '@nestjs/swagger';

export class MortgageAddendum {
  @ApiProperty({
    description: 'Will the buyer be financing this property?',
    example: true,
  })
  willFinance: boolean;

  @ApiProperty({
    description: 'Is the buyer currently working with a mortgage company?',
    example: false,
    required: false,
  })
  hasExistingMortgageCompany?: boolean;

  @ApiProperty({
    description:
      'Is the buyer interested in seeing if we can lower their monthly mortgage payment?',
    example: true,
    required: false,
  })
  interestedInLowerPayment?: boolean;

  @ApiProperty({
    description:
      'Whether the buyer is eligible for PHM (Preferred Home Mortgage) referral',
    example: true,
  })
  isPhmReferralEligible: boolean;

  @ApiProperty({
    description: 'Timestamp when questionnaire was submitted',
    example: '2025-12-10T06:00:00.000Z',
  })
  submittedAt: Date;
}
