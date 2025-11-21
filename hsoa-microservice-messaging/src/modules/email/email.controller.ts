// typescript
import {
  Controller,
  Post,
  Body,
  HttpStatus,
  HttpException,
  UseInterceptors,
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  SendEmailRequest,
  SendEmailResponse,
  SendEmailTemplateRequest,
  EmailOperations,
} from '@hsoa/hsoa-api-messaging';
import { EmailService } from './email.service';
import { LocationHeaderInterceptor } from '@hsoa/hsoa-library-commons';

@ApiTags('Email')
@Controller('/api/v1/messaging')
export class EmailController implements EmailOperations {
  constructor(private readonly emailService: EmailService) {}

  @Post('/email')
  @ApiOperation({ summary: 'Send email message' })
  @ApiResponse({
    status: 200,
    description: 'Email sent successfully',
    type: SendEmailResponse,
  })
  @ApiResponse({ status: 500, description: 'Failed to send email' })
  async sendEmail(
    @Body() request: SendEmailRequest,
  ): Promise<SendEmailResponse> {
    try {
      return await this.emailService.sendEmail(request);
    } catch (error) {
      throw new HttpException(
        'Failed to send email',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Post('/email-template')
  @ApiOperation({ summary: 'Send email using template' })
  @ApiResponse({
    status: 200,
    description: 'Email template sent successfully',
    type: SendEmailResponse,
  })
  @ApiResponse({ status: 500, description: 'Failed to send email' })
  @UseInterceptors(
    new LocationHeaderInterceptor('/api/v1/messaging/email-template'),
  )
  async sendEmailTemplate(
    @Body() request: SendEmailTemplateRequest,
  ): Promise<SendEmailResponse> {
    try {
      return await this.emailService.sendEmailTemplate(request);
    } catch (error) {
      throw new HttpException(
        'Failed to send email',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
