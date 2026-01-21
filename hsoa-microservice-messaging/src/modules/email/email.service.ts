import { BadRequestException, Injectable } from '@nestjs/common';
import { EmailFactory } from './email.factory';
import {
  SendEmailRequest,
  SendEmailResponse,
  SendEmailTemplateRequest,
  EmailTemplate,
} from '@hsoa/hsoa-api-messaging';
import { ConfigService } from '@hsoa/hsoa-library-config';
import { LoggerService } from '@hsoa/hsoa-library-logging';

@Injectable()
export class EmailService {
  constructor(
    private readonly emailFactory: EmailFactory,
    private readonly configService: ConfigService,
    private readonly logger: LoggerService,
  ) {}

  async sendEmail(request: SendEmailRequest): Promise<SendEmailResponse> {
    const factoryService = this.emailFactory.getMessageService();
    return await factoryService.sendEmail(request);
  }

  async sendTemplatedEmail(
    request: SendEmailTemplateRequest,
  ): Promise<SendEmailResponse> {
    const factoryService = this.emailFactory.getMessageService();
    return await factoryService.sendTemplatedEmail(request);
  }

  async sendEmailTemplate(
    request: SendEmailTemplateRequest,
  ): Promise<SendEmailResponse> {
    this.validateTemplatePayload(request.template, request.data);
    const sendGridConfig = this.configService.getSendGridConfig('arrive');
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
        if (!data['agentFirstName'] || data['agentFirstName'] === '') {
          this.logger.error(
            `Agent first name is required in payload data for email template ${template}`,
            undefined,
            EmailService.name,
          );
          throw new BadRequestException({
            statusCode: 400,
            message: `Agent first name is required in payload data for email template ${template}`,
          });
        }
        if (!data['agentLastName'] || data['agentLastName'] === '') {
          this.logger.error(
            `Agent last name is required in payload data for email template ${template}`,
            undefined,
            EmailService.name,
          );
          throw new BadRequestException({
            statusCode: 400,
            message: `Agent last name is required in payload data for email template ${template}`,
          });
        }
        if (!data['agentPhoneNumber'] || data['agentPhoneNumber'] === '') {
          this.logger.error(
            `Agent phone number is required in payload data for email template ${template}`,
            undefined,
            EmailService.name,
          );
          throw new BadRequestException({
            statusCode: 400,
            message: `Agent phone number is required in payload data for email template ${template}`,
          });
        }
        if (!data['agentEmail'] || data['agentEmail'] === '') {
          this.logger.error(
            `Agent email is required in payload data for email template ${template}`,
            undefined,
            EmailService.name,
          );
          throw new BadRequestException({
            statusCode: 400,
            message: `Agent email is required in payload data for email template ${template}`,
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
        if (!data['agentFirstName'] || data['agentFirstName'] === '') {
          this.logger.error(
            `Agent first name is required in payload data for email template ${template}`,
            undefined,
            EmailService.name,
          );
          throw new BadRequestException({
            statusCode: 400,
            message: `Agent first name is required in payload data for email template ${template}`,
          });
        }
        if (!data['agentLastName'] || data['agentLastName'] === '') {
          this.logger.error(
            `Agent last name is required in payload data for email template ${template}`,
            undefined,
            EmailService.name,
          );
          throw new BadRequestException({
            statusCode: 400,
            message: `Agent last name is required in payload data for email template ${template}`,
          });
        }
        if (!data['agentPhoneNumber'] || data['agentPhoneNumber'] === '') {
          this.logger.error(
            `Agent phone number is required in payload data for email template ${template}`,
            undefined,
            EmailService.name,
          );
          throw new BadRequestException({
            statusCode: 400,
            message: `Agent phone number is required in payload data for email template ${template}`,
          });
        }
        if (!data['agentEmail'] || data['agentEmail'] === '') {
          this.logger.error(
            `Agent email is required in payload data for email template ${template}`,
            undefined,
            EmailService.name,
          );
          throw new BadRequestException({
            statusCode: 400,
            message: `Agent email is required in payload data for email template ${template}`,
          });
        }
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
}
