import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsObject } from 'class-validator';
import { EmailRecipientModel } from '../email-recipient.model';
import { EmailTemplate } from '../email-template.enums';

export class SendTemplatedEmailRequest {
  @ApiProperty({
    description: 'Message Template to Send',
    example: 'BUYER_ARRIVE_APP_LINK',
  })
  @IsNotEmpty()
  template: EmailTemplate;

  @ApiProperty({
    description: 'Email Recipient Model for Recipient',
  })
  @IsNotEmpty({ each: true })
  recipient: EmailRecipientModel;

  @ApiProperty({
    description: 'Email Recipient Model for Sender',
  })
  sender?: EmailRecipientModel;

  @ApiProperty({
    description: 'Key-Value pair data to merge into the Email template',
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
