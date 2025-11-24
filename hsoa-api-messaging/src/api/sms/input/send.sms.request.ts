import { ApiProperty } from '@nestjs/swagger';
import { IsMobilePhone, IsNotEmpty, IsString } from 'class-validator';

export class SendSmsRequest {
  @ApiProperty({
    description: 'Recipient US phone in international number format',
  })
  @IsNotEmpty()
  @IsMobilePhone('en-US')
  smsTo: string;

  @ApiProperty({
    description: 'SMS message content',
  })
  @IsNotEmpty()
  @IsString()
  smsBody: string;
}
