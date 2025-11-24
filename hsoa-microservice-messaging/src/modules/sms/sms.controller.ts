// typescript
import {
  Body,
  Controller,
  HttpException,
  HttpStatus,
  Post,
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  SendSmsRequest,
  SendSmsResponse,
  SendSmsTemplateRequest,
  SmsOperations,
} from '@hsoa/hsoa-api-messaging';
import { SmsService } from './sms.service';

@ApiTags('SMS')
@Controller('/api/v1/messaging')
export class SmsController implements SmsOperations {
  constructor(private readonly smsService: SmsService) {}

  @Post('/sms')
  @ApiOperation({ summary: 'Send SMS message' })
  @ApiResponse({
    status: 200,
    description: 'SMS sent successfully',
    type: SendSmsResponse,
  })
  @ApiResponse({ status: 500, description: 'Failed to send SMS' })
  async sendSms(@Body() request: SendSmsRequest): Promise<SendSmsResponse> {
    try {
      return await this.smsService.sendSms(request);
    } catch (error) {
      throw new HttpException(
        'Failed to send SMS',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Post('/sms-template')
  @ApiOperation({ summary: 'Send SMS using template' })
  @ApiResponse({
    status: 200,
    description: 'SMS template sent successfully',
    type: SendSmsResponse,
  })
  @ApiResponse({ status: 500, description: 'Failed to send SMS' })
  async sendSmsTemplate(
    @Body() request: SendSmsTemplateRequest,
  ): Promise<SendSmsResponse> {
    try {
      return await this.smsService.sendSmsTemplate(request);
    } catch (error) {
      throw new HttpException(
        'Failed to send SMS',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
