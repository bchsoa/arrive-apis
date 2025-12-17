import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';

export class SubmitMortgageQuestionnaireRequest {
  @ApiProperty({
    description:
      'Will the buyer be financing this property? Defaults to true if not provided.',
    example: true,
    required: false,
  })
  @IsOptional()
  @IsBoolean({ message: 'willFinance must be a boolean' })
  willFinance?: boolean;

  @ApiProperty({
    description: 'Is the buyer currently working with a mortgage company?',
    example: false,
    required: false,
  })
  @IsOptional()
  @IsBoolean({ message: 'hasExistingMortgageCompany must be a boolean' })
  hasExistingMortgageCompany?: boolean;

  @ApiProperty({
    description:
      'Is the buyer interested in seeing if we can lower their monthly mortgage payment?',
    example: true,
    required: false,
  })
  @IsOptional()
  @IsBoolean({ message: 'interestedInLowerPayment must be a boolean' })
  interestedInLowerPayment?: boolean;
}
