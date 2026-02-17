import { IsBoolean, IsPhoneNumber, ValidateIf } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateTcpaConsentRequest {
  @ApiProperty({
    description: 'User phone number, only required if tcpaConsentGiven is true',
    example: '+14703801258',
  })
  // phone validation only required if tcpaConsentGiven is true
  @ValidateIf((r: UpdateTcpaConsentRequest) => r.tcpaConsentGiven)
  @IsPhoneNumber()
  phone?: string;

  @ApiProperty({
    description: 'Whether the user has given TCPA consent',
    example: true,
  })
  @IsBoolean()
  tcpaConsentGiven: boolean;
}
