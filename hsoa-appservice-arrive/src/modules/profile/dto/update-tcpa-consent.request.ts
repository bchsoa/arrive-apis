import { IsBoolean, IsPhoneNumber } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateTcpaConsentRequest {
  @ApiProperty({
    description: 'User phone number',
    example: '+14703801258',
  })
  @IsPhoneNumber()
  phone: string;

  @ApiProperty({
    description: 'Whether the user has given TCPA consent',
    example: true,
  })
  @IsBoolean()
  tcpaConsentGiven: boolean;
}
