import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import {
  SendEmailRequest,
  SendEmailResponse,
  SendEmailTemplateRequest,
  EmailTemplate,
} from '@hsoa/hsoa-api-messaging';
import { ConfigService } from '@hsoa/hsoa-library-config';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import type { EmailSenderService } from './email-sender.service';
import { EMAIL_SENDER_SERVICE_INJECTION_TOKEN } from './email-sender.provider';

@Injectable()
export class EmailService {
  constructor(
    private readonly configService: ConfigService,
    private readonly logger: LoggerService,
    @Inject(EMAIL_SENDER_SERVICE_INJECTION_TOKEN)
    private readonly emailSenderService: EmailSenderService,
  ) {}

  async sendEmail(request: SendEmailRequest): Promise<SendEmailResponse> {
    const emailSenderService = this.emailSenderService;
    return await emailSenderService.sendEmail(request);
  }

  async sendTemplatedEmail(
    request: SendEmailTemplateRequest,
  ): Promise<SendEmailResponse> {
    const emailSenderService = this.emailSenderService;
    return await emailSenderService.sendTemplatedEmail(request);
  }

  async sendEmailTemplate(
    request: SendEmailTemplateRequest,
  ): Promise<SendEmailResponse> {
    this.validateTemplatePayload(request.template, request.data);
    const sendGridConfig = this.configService.getEmailConfig('arrive');
    const sendPayload: SendEmailTemplateRequest = {
      template: request.template,
      recipient: request.recipient,
      sender: request.sender ?? {
        firstName: sendGridConfig.senderFirstName ?? 'Arrive',
        lastName: sendGridConfig.senderLastName ?? 'App',
        emailAddress: sendGridConfig.senderEmail ?? '',
      },
      data: request.data,
    };
    return await this.sendTemplatedEmail(sendPayload);
  }

  validateTemplatePayload(
    template: EmailTemplate,
    data: Record<string, string> | undefined,
  ): void {
    if (!data) {
      this.logger.error(
        `Payload data is required for templated emails`,
        undefined,
        EmailService.name,
      );
      throw new BadRequestException({
        statusCode: 400,
        message: `Payload data is required for templated emails`,
      });
    }

    switch (template) {
      case EmailTemplate.BUYER_ARRIVE_APP_LINK:
        this.validateTemplatePayloadforAgentSignature(data);
        if (!data['url'] || data['url'] === '') {
          this.logger.error(
            `Url is required in payload data for email template ${template}`,
            undefined,
            EmailService.name,
          );
          throw new BadRequestException({
            statusCode: 400,
            message: `Url is required in payload data for email template ${template}`,
          });
        }
        break;
      case EmailTemplate.BAA_COMPLETED_AGENT_EMAIL:
        if (!data['buyerFirstName'] || data['buyerFirstName'] === '') {
          this.logger.error(
            `Buyer first name is required in payload data for email template ${template}`,
            undefined,
            EmailService.name,
          );
          throw new BadRequestException({
            statusCode: 400,
            message: `Buyer first name is required in payload data for email template ${template}`,
          });
        }
        if (!data['buyerLastName'] || data['buyerLastName'] === '') {
          this.logger.error(
            `Buyer last name is required in payload data for email template ${template}`,
            undefined,
            EmailService.name,
          );
          throw new BadRequestException({
            statusCode: 400,
            message: `Buyer last name is required in payload data for email template ${template}`,
          });
        }
        break;
      case EmailTemplate.BAA_COMPLETED_BUYER_EMAIL:
        this.validateTemplatePayloadforAgentSignature(data);
        break;
      default:
        this.logger.error(
          `Unsupported email message template: ${template}`,
          undefined,
          EmailService.name,
        );
        throw new BadRequestException({
          statusCode: 400,
          message: `Unsupported email message template: ${template}`,
        });
    }
  }

  validateTemplatePayloadforAgentSignature(data: Record<string, string>): void {
    if (!data['agentFirstName'] || data['agentFirstName'] === '') {
      this.logger.error(
        `Agent first name is required in payload data for agent signature in email template`,
        undefined,
        EmailService.name,
      );
      throw new BadRequestException({
        statusCode: 400,
        message: `Agent first name is required in payload data for agent signature in email template`,
      });
    }
    if (!data['agentLastName'] || data['agentLastName'] === '') {
      this.logger.error(
        `Agent last name is required in payload data for agent signature in email template`,
        undefined,
        EmailService.name,
      );
      throw new BadRequestException({
        statusCode: 400,
        message: `Agent last name is required in payload data for agent signature in email template`,
      });
    }
    if (!data['agentPhoneNumber'] || data['agentPhoneNumber'] === '') {
      this.logger.error(
        `Agent phone number is required in payload data for agent signature in email template`,
        undefined,
        EmailService.name,
      );
      throw new BadRequestException({
        statusCode: 400,
        message: `Agent phone number is required in payload data for agent signature in email template`,
      });
    }
    if (!data['agentEmail'] || data['agentEmail'] === '') {
      this.logger.error(
        `Agent email is required in payload data for agent signature in email template`,
        undefined,
        EmailService.name,
      );
      throw new BadRequestException({
        statusCode: 400,
        message: `Agent email is required in payload data for agent signature in email template`,
      });
    }
    if (!data['brokerageName'] || data['brokerageName'] === '') {
      this.logger.error(
        `Brokerage name is required in payload data for agent signature in email template`,
        undefined,
        EmailService.name,
      );
      throw new BadRequestException({
        statusCode: 400,
        message: `Brokerage name is required in payload data for agent signature in email template`,
      });
    }
  }
}
