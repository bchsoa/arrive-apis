import {
  Injectable,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import * as path from 'path';
import * as fs from 'fs';
import sgMail from '@sendgrid/mail';
import { MailDataRequired } from '@sendgrid/mail';
import {
  SendEmailRequest,
  SendEmailResponse,
  SendTemplatedEmailRequest,
  EmailTemplate,
} from '@hsoa/hsoa-api-messaging';
import { checkFileExistence } from '@hsoa/hsoa-library-commons';
import { SendGridAttachment } from 'src/models/send-grid-attachment.model';
import { SendGridTemplateParameters } from 'src/models/send-grid-template-parameters.model';
import {
  ConfigService,
  EmailProvider,
  SendGridConfig,
} from '@hsoa/hsoa-library-config';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import { EmailSenderService } from './email-sender.service';
import { footerCopyright } from './email-template.service';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';

// file-type is ESM-only, use dynamic import
async function getFileType(filePath: string) {
  const { fileTypeFromFile } = await import('file-type');
  return fileTypeFromFile(filePath);
}

@Injectable()
export class SendgridEmailSenderService implements EmailSenderService {
  constructor(
    private readonly configService: ConfigService,
    private readonly logger: LoggerService,
    private readonly httpService: HttpService,
  ) {}

  async sendEmail(payload: SendEmailRequest): Promise<SendEmailResponse> {
    const response = new SendEmailResponse();
    const sendGridConfig = this.configService.getEmailConfig(
      'arrive',
    ) as SendGridConfig;

    if (sendGridConfig.provider !== EmailProvider.SENDGRID) {
      throw new ConflictException(
        'SendGrid service requires SendGrid provider configuration',
      );
    }

    sgMail.setApiKey(sendGridConfig.apiKey);
    const attachments: SendGridAttachment[] = [];

    if (payload.attachmentPaths) {
      const attachPathsArray: string[] = payload.attachmentPaths.split(';');
      for (const fullAttachmentPath of attachPathsArray) {
        if (await checkFileExistence(fullAttachmentPath)) {
          const fileType = await getFileType(fullAttachmentPath);
          if (fileType) {
            attachments.push({
              content: fs.readFileSync(fullAttachmentPath).toString('base64'),
              filename: path.basename(fullAttachmentPath),
              type: fileType.mime,
              disposition: 'attachment',
            });
          }
        }
      }
    }

    if (payload.attachmentUrls.length > 0) {
      for (const attachmentUrl of payload.attachmentUrls) {
        try {
          const response = await firstValueFrom(
            this.httpService.get<ArrayBuffer>(attachmentUrl.url, {
              responseType: 'arraybuffer',
            }),
          );
          const buffer = Buffer.from(response.data);

          attachments.push({
            content: buffer.toString('base64'),
            filename: attachmentUrl.name,
            type: 'application/pdf',
            disposition: 'attachment',
          });
        } catch (err) {
          const errorMessage =
            err instanceof Error ? err.message : 'Unknown error';
          this.logger.error(
            `Failed to fetch remote attachment: ${attachmentUrl.name} at URL: ${attachmentUrl.url}, error: ${errorMessage}`,
          );
        }
      }
    }

    const toArray: string[] = payload.to.split(';');
    const ccArray: string[] = (payload.cc ?? '').split(';');
    const bccArray: string[] = (payload.bcc ?? '').split(';');
    const messageCategoryArray: string[] = (
      payload.messageCategories ?? ''
    ).split(';');

    const msg: MailDataRequired = {
      personalizations: [
        {
          to: toArray,
          cc: ccArray,
          bcc: bccArray,
          customArgs: {
            party_id: payload.partyId!,
          },
        },
      ],
      from: sendGridConfig.senderEmail,
      replyTo: payload.replyTo,
      subject: payload.subject,
      text: payload.text,
      html: payload.html,
      attachments: attachments,
      categories: messageCategoryArray,
      trackingSettings: {
        clickTracking: {
          enable: true,
          enableText: false,
        },
        openTracking: {
          enable: true,
        },
        subscriptionTracking: {
          enable: false,
        },
      },
      mailSettings: {
        footer: {
          enable: true,
          text: footerCopyright,
          html: `<p>${footerCopyright}</p>`,
        },
      },
    };

    try {
      await sgMail.send(msg).then(() => {
        response.status = 200;
      });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      const errorResponse = error as {
        response?: { body: unknown };
        status?: number;
        message?: string;
        errorCode?: string;
      };

      this.logger.error(
        `Sendgrid send returned ${errorResponse.status ?? 500} message: ${errorResponse.message ?? errorMessage}`,
        errorResponse.errorCode ?? '',
        SendgridEmailSenderService.name,
      );
      response.status = errorResponse.status ?? 500;
      response.message = errorResponse.message ?? errorMessage;
      response.errorCode = errorResponse.errorCode ?? '';
    }
    return response;
  }

  async sendTemplatedEmail(
    payload: SendTemplatedEmailRequest,
  ): Promise<SendEmailResponse> {
    const response = new SendEmailResponse();
    const sendGridConfig = this.configService.getEmailConfig(
      'arrive',
    ) as SendGridConfig;

    if (sendGridConfig.provider !== EmailProvider.SENDGRID) {
      throw new ConflictException(
        'SendGrid service requires SendGrid provider configuration',
      );
    }

    sgMail.setApiKey(sendGridConfig.apiKey);

    const sendGridTemplateParameters = this.getSendGridTemplateParameters(
      payload.template,
    );

    const msg: MailDataRequired = {
      personalizations: [
        {
          to: [
            {
              email: payload.recipient.emailAddress,
              name: `${payload.recipient.firstName} ${payload.recipient.lastName}`.trim(),
            },
          ],
          customArgs: {
            party_id: payload.recipient.partyId ?? '',
          },
        },
      ],
      from: {
        email: sendGridConfig.senderEmail,
        name: `${payload.sender?.firstName ?? ''} ${payload.sender?.lastName ?? ''}`.trim(),
      },
      templateId: sendGridTemplateParameters.sendGridTemplateId,
      dynamicTemplateData: {
        recipient_first_name: payload.recipient.firstName ?? '',
        recipient_last_name: payload.recipient.lastName ?? '',
        sender_first_name: payload.sender?.firstName ?? '',
        sender_last_name: payload.sender?.lastName ?? '',
        agent_first_name: payload.data?.['agentFirstName'] ?? '',
        agent_last_name: payload.data?.['agentLastName'] ?? '',
        agent_email: payload.data?.['agentEmail'] ?? '',
        agent_phone: payload.data?.['agentPhoneNumber'] ?? '',
        brokerage_name: payload.data?.['brokerageName'] ?? '',
        buyer_first_name: payload.data?.['buyerFirstName'] ?? '',
        buyer_last_name: payload.data?.['buyerLastName'] ?? '',
        footer_disclosure: payload.data?.['footerDisclosure'] ?? '',
        footer_copyright: footerCopyright,
        arrive_url: payload.data?.['url'] ?? '',
      },
      categories: sendGridTemplateParameters.sendGridCategories,
      trackingSettings: {
        clickTracking: {
          enable: true,
          enableText: false,
        },
        openTracking: {
          enable: true,
        },
        subscriptionTracking: {
          enable: false,
        },
      },
    };

    if (
      payload.data?.['replyTo'] != null &&
      payload.data?.['replyTo'] != undefined &&
      payload.data['replyTo'] === payload.data?.['agentEmail']
    ) {
      msg.replyTo = payload.data['replyTo'];
    }

    if (
      sendGridTemplateParameters.sendGridAsmGroupId &&
      sendGridTemplateParameters.sendGridAsmGroupId > 0
    ) {
      msg.asm = {
        groupId: sendGridTemplateParameters.sendGridAsmGroupId,
        groupsToDisplay: sendGridTemplateParameters.sendGridAsmGroupsToDisplay,
      };
    }

    try {
      await sgMail.send(msg).then(() => {
        response.status = 200;
      });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      const errorResponse = error as {
        response?: { body: unknown };
        status?: number;
        message?: string;
        errorCode?: string;
      };

      this.logger.error(
        `Sendgrid send returned ${errorResponse.status ?? 500} message: ${errorResponse.message ?? errorMessage}`,
        errorResponse.errorCode ?? '',
        SendgridEmailSenderService.name,
      );
      response.status = errorResponse.status ?? 500;
      response.message = errorResponse.message ?? errorMessage;
      response.errorCode = errorResponse.errorCode ?? '';
    }
    return response;
  }

  getSendGridTemplateParameters(
    template: EmailTemplate,
  ): SendGridTemplateParameters {
    const sendGridConfig = this.configService.getEmailConfig(
      'arrive',
    ) as SendGridConfig;

    if (sendGridConfig.provider !== EmailProvider.SENDGRID) {
      throw new ConflictException(
        'SendGrid service requires SendGrid provider configuration',
      );
    }

    const sendGridTemplateParameters = new SendGridTemplateParameters();
    switch (template) {
      case EmailTemplate.BUYER_ARRIVE_APP_LINK:
        sendGridTemplateParameters.sendGridTemplateId =
          sendGridConfig.baaEmailTemplateId;
        sendGridTemplateParameters.sendGridCategories = [
          'Buyer',
          'ArriveAppLink',
        ];
        sendGridTemplateParameters.sendGridAsmGroupId =
          sendGridConfig.arriveUnsubscribeGroupId;
        sendGridTemplateParameters.sendGridAsmGroupsToDisplay = [
          sendGridTemplateParameters.sendGridAsmGroupId,
        ];
        break;
      case EmailTemplate.BAA_COMPLETED_AGENT_EMAIL:
        sendGridTemplateParameters.sendGridTemplateId =
          sendGridConfig.baaCompletedAgentEmailTemplateId;
        sendGridTemplateParameters.sendGridCategories = [
          'Buyer',
          'BAACompletedAgentEmail',
        ];
        break;
      case EmailTemplate.BAA_COMPLETED_BUYER_EMAIL:
        sendGridTemplateParameters.sendGridTemplateId =
          sendGridConfig.baaCompletedBuyerEmailTemplateId;
        sendGridTemplateParameters.sendGridCategories = [
          'Buyer',
          'BAACompletedBuyerEmail',
        ];
        sendGridTemplateParameters.sendGridAsmGroupId =
          sendGridConfig.arriveUnsubscribeGroupId;
        sendGridTemplateParameters.sendGridAsmGroupsToDisplay = [
          sendGridTemplateParameters.sendGridAsmGroupId,
        ];
        break;
      default:
        throw new BadRequestException(`Unsupported message type: ${template}`);
    }
    return sendGridTemplateParameters;
  }
}
