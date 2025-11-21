import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsObject, IsOptional } from 'class-validator';
import { SmsRecipientModel } from '../sms-recipient-model';
import { SmsTemplate } from '../sms-template.enums';

export class SendSmsTemplateRequest {
  @ApiProperty({
    description: 'Message Type to Send',
    example: 'BUYER_ARRIVE_APP_LINK',
  })
  @IsNotEmpty()
  template: SmsTemplate;

  @ApiProperty({
    description: 'SMS Recipient Model for Recipient',
  })
  @IsNotEmpty({ each: true })
  recipient: SmsRecipientModel;

  @ApiProperty({
    description: 'SMS Recipient Model for Sender',
  })
  sender?: SmsRecipientModel;

  @ApiProperty({
    description: 'Key-Value pair data to merge into the SMS template',
    type: 'object',
    additionalProperties: { type: 'string' },
    example: {
      url: 'https://example.com/welcome',
      startDate: '2024-07-01',
    },
  })
  @IsOptional()
  @IsObject()
  data?: Record<string, string>;
}
