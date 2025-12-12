import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsObject } from 'class-validator';

export class UpdateBrokerageTransactionAddendumRequest {
  @ApiProperty({
    description: 'Mortgage addendum data (JSON)',
    example: {
      willFinance: true,
      hasExistingMortgageCompany: false,
      interestedInLowerPayment: true,
      isPhmReferralEligible: true,
      submittedAt: '2025-12-10T06:00:00.000Z',
    },
    required: false,
  })
  @IsObject()
  mortgageAddendum?: Record<string, any>;

  @ApiProperty({
    description: 'Title addendum data (JSON)',
    required: false,
  })
  @IsObject()
  titleAddendum?: Record<string, any>;

  @ApiProperty({
    description: 'Insurance addendum data (JSON)',
    required: false,
  })
  @IsObject()
  insuranceAddendum?: Record<string, any>;
}
