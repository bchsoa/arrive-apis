import { Injectable } from '@nestjs/common';
import sgMail from '@sendgrid/mail';
import { MailDataRequired } from '@sendgrid/mail';
import { SendEmailRequest, SendEmailResponse } from '@hsoa/hsoa-api-messaging';
import { checkFileExistence } from '@hsoa/hsoa-library-commons';
import { SendGridAttachment } from '../../models/send-grid-attachment.model';
import { randomUUID } from 'crypto';

// file-type is ESM-only, use dynamic import
async function getFileType(filePath: string) {
  const { fileTypeFromFile } = await import('file-type');
  return fileTypeFromFile(filePath);
}

//https://www.twilio.com/docs/sendgrid/api-reference/mail-send/mail-send

//TODO Handle unsubscribes (asm object)
//TODO Separate function to send SendGrid template email

@Injectable()
export class SendgridEmailService {
  async sendEmail(payload: SendEmailRequest): Promise<SendEmailResponse> {
    const response = new SendEmailResponse();
    response.id = randomUUID();
    const apiKey: string | undefined = process.env.SENDGRID_API_KEY;
    if (!apiKey) {
      throw new Error('SENDGRID_API_KEY is not defined in the configuration');
    }
    sgMail.setApiKey(apiKey);
    const attachments: SendGridAttachment[] = [];

    if (payload.attachmentPaths) {
      const path = require('path');
      const fs = require('fs');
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

    const from: string =
      process.env.SENDGRID_SENDER_EMAIL ?? 'jschearer@bhhsne.com';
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
      from: from,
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
          text: `Copyright ${new Date().getFullYear()} BHH Affiliates, LLC. Real Estate Brokerage Services are offered through the network member franchisees of BHH Affiliates, LLC. Most franchisees are independently owned and operated. Berkshire Hathaway HomeServices and the Berkshire Hathaway HomeServices symbol are registered service marks of Columbia Insurance Company, a Berkshire Hathaway affiliate. Information not verified or guaranteed. If your property is currently listed with a Broker, this is not intended as a solicitation. Equal Housing Opportunity.`,
          html: `<p>Copyright &copy; ${new Date().getFullYear()} BHH Affiliates, LLC. Real Estate Brokerage Services are offered through the network member franchisees of BHH Affiliates, LLC. Most franchisees are independently owned and operated. Berkshire Hathaway HomeServices and the Berkshire Hathaway HomeServices symbol are registered service marks of Columbia Insurance Company, a Berkshire Hathaway affiliate. Information not verified or guaranteed. If your property is currently listed with a Broker, this is not intended as a solicitation. Equal Housing Opportunity.</p>`,
        },
      },
    };

    try {
      await sgMail.send(msg).then(() => {
        response.status = 200;
      });
    } catch (error) {
      console.error(error.response?.body || error.message);
      response.status = error.status;
      response.message = error.message;
      response.errorCode = error.errorCode;
      throw error;
    }
    return response;
  }
}
