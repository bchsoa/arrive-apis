import { EmailTemplate } from '@hsoa/hsoa-api-messaging';
import { ConfigService } from '@hsoa/hsoa-library-config';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import { BadRequestException } from '@nestjs/common';

export const footerCopyright: string = `Copyright ${new Date().getFullYear()} Arrive and HomeServices of America, Inc.  All rights reserved. Equal Housing Opportunity`;

export class EmailTemplateService {
  constructor(
    private readonly configService: ConfigService,
    private readonly logger: LoggerService,
  ) {}

  getFooterDisclosure(url: string): string {
    if (!url || url === '') {
      return '';
    }
    return `This email contains a secure link to Arrive designed for the initial recipient. Please do not forward or share this email or link with others. If you believe this email was sent to you in error, please contact the sender.`;
  }

  isSentAsAgent(template: EmailTemplate): boolean {
    let sendAsAgent: boolean = false;
    switch (template) {
      case EmailTemplate.BUYER_ARRIVE_APP_LINK:
      case EmailTemplate.BAA_COMPLETED_BUYER_EMAIL:
        sendAsAgent = true;
        break;
    }
    return sendAsAgent;
  }

  validateTemplatePayload(
    template: EmailTemplate,
    data: Record<string, string> | undefined,
  ): void {
    if (!data) {
      this.logger.error(
        `Payload data is required for templated emails`,
        undefined,
        'EmailTemplateService',
      );
      throw new BadRequestException({
        statusCode: 400,
        message: `Payload data is required for templated emails`,
      });
    }

    switch (template) {
      case EmailTemplate.BUYER_ARRIVE_APP_LINK:
        this.validateTemplatePayloadForAgentSignature(data);
        if (!data['url'] || data['url'] === '') {
          this.logger.error(
            `Url is required in payload data for email template ${template}`,
            undefined,
            'EmailTemplateService',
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
            'EmailTemplateService',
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
            'EmailTemplateService',
          );
          throw new BadRequestException({
            statusCode: 400,
            message: `Buyer last name is required in payload data for email template ${template}`,
          });
        }
        break;
      case EmailTemplate.BAA_COMPLETED_BUYER_EMAIL:
        this.validateTemplatePayloadForAgentSignature(data);
        break;
      default:
        this.logger.error(
          `Unsupported email message template: ${template}`,
          undefined,
          'EmailTemplateService',
        );
        throw new BadRequestException({
          statusCode: 400,
          message: `Unsupported email message template: ${template}`,
        });
    }
  }

  validateTemplatePayloadForAgentSignature(data: Record<string, string>): void {
    if (!data['agentFirstName'] || data['agentFirstName'] === '') {
      this.logger.error(
        `Agent first name is required in payload data for agent signature in email template`,
        undefined,
        'EmailTemplateService',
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
        'EmailTemplateService',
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
        'EmailTemplateService',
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
        'EmailTemplateService',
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
        'EmailTemplateService',
      );
      throw new BadRequestException({
        statusCode: 400,
        message: `Brokerage name is required in payload data for agent signature in email template`,
      });
    }
  }
}
