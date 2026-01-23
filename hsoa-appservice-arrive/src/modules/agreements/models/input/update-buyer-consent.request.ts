import { IsBoolean, IsDateString, IsPhoneNumber } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateBuyerConsentRequest {
  @ApiProperty({
    description: 'Buyer phone number',
    example: '+14703801258',
  })
  @IsPhoneNumber()
  phone: string;

  @ApiProperty({
    description: 'Whether the buyer has given TCPA consent',
    example: true,
  })
  @IsBoolean()
  tcpaConsentGiven: boolean;

  @ApiProperty({
    description: 'Timestamp when TCPA consent was given',
    example: '2026-01-23T05:13:37.799Z',
  })
  @IsDateString()
  tcpaConsentTimestamp: string;
}
