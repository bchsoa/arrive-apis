import { ConflictException, Injectable } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { Transporter } from 'nodemailer';
import {
  SendEmailRequest,
  SendEmailResponse,
  SendTemplatedEmailRequest,
} from '@hsoa/hsoa-api-messaging';
import {
  ConfigService,
  EmailProvider,
  SmtpConfig,
} from '@hsoa/hsoa-library-config';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import { EmailSenderService } from './email-sender.service';
import {
  EmailTemplateService,
  footerCopyright,
} from './email-template.service';

@Injectable()
export class SmtpEmailSenderService implements EmailSenderService {
  private transporter: Transporter;

  constructor(
    private readonly configService: ConfigService,
    private readonly logger: LoggerService,
    private readonly emailTemplateService: EmailTemplateService,
  ) {
    const smtpConfig = this.configService.getEmailConfig(
      'arrive',
    ) as SmtpConfig;

    if (smtpConfig.provider !== 'smtp') {
      throw new Error('SMTP service requires SMTP provider configuration');
    }

    // Create nodemailer transporter
    this.transporter = nodemailer.createTransport({
      host: smtpConfig.host,
      port: smtpConfig.port,
      secure: smtpConfig.secure ?? false,
      auth:
        smtpConfig.username && smtpConfig.password
          ? {
              user: smtpConfig.username,
              pass: smtpConfig.password,
            }
          : undefined,
    });

    this.logger.log(
      `SMTP Email Service initialized with host: ${smtpConfig.host}:${smtpConfig.port}`,
      SmtpEmailSenderService.name,
    );
  }

  async sendEmail(payload: SendEmailRequest): Promise<SendEmailResponse> {
    const response = new SendEmailResponse();
    const smtpConfig = this.configService.getEmailConfig(
      'arrive',
    ) as SmtpConfig;

    if (smtpConfig.provider !== EmailProvider.SMTP) {
      throw new ConflictException(
        'SMTP service requires SMTP provider configuration',
      );
    }

    try {
      const toArray: string[] = payload.to.split(';').filter((e) => e.trim());
      const ccArray: string[] = (payload.cc ?? '')
        .split(';')
        .filter((e) => e.trim());
      const bccArray: string[] = (payload.bcc ?? '')
        .split(';')
        .filter((e) => e.trim());

      const htmlWithFooter = payload.html
        ? `${payload.html}<br/><br/><p style="color: #666; font-size: 12px;">${footerCopyright}</p>`
        : undefined;

      const textWithFooter = payload.text
        ? `${payload.text}\n\n${footerCopyright}`
        : undefined;

      await this.transporter.sendMail({
        from: `${smtpConfig.senderFirstName} ${smtpConfig.senderLastName} <${smtpConfig.senderEmail}>`,
        to: toArray,
        cc: ccArray.length > 0 ? ccArray : undefined,
        bcc: bccArray.length > 0 ? bccArray : undefined,
        replyTo: payload.replyTo,
        subject: payload.subject,
        text: textWithFooter,
        html: htmlWithFooter,
      });

      response.status = 200;
      this.logger.log(
        `SMTP email sent successfully to ${toArray.join(', ')}`,
        SmtpEmailSenderService.name,
      );
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';

      this.logger.error(
        `SMTP send failed: ${errorMessage}`,
        error instanceof Error ? error.stack : '',
        SmtpEmailSenderService.name,
      );

      response.status = 500;
      response.message = errorMessage;
    }

    return response;
  }

  async sendTemplatedEmail(
    payload: SendTemplatedEmailRequest,
  ): Promise<SendEmailResponse> {
    const response = new SendEmailResponse();
    const smtpConfig = this.configService.getEmailConfig(
      'arrive',
    ) as SmtpConfig;

    if (smtpConfig.provider !== EmailProvider.SMTP) {
      throw new ConflictException(
        'SMTP service requires SMTP provider configuration',
      );
    }

    try {
      // For local development, we'll render a simple HTML email
      // In production with SendGrid, templates are handled server-side
      const html = this.renderTemplateAsHtml(payload);

      await this.transporter.sendMail({
        from: `${smtpConfig.senderFirstName} ${smtpConfig.senderLastName} <${smtpConfig.senderEmail}>`,
        to: `${payload.recipient.firstName} ${payload.recipient.lastName} <${payload.recipient.emailAddress}>`,
        replyTo: smtpConfig.senderEmail,
        subject: this.getSubjectForTemplate(payload),
        html: html,
      });

      response.status = 200;
      this.logger.log(
        `SMTP templated email sent successfully to ${payload.recipient.emailAddress}`,
        SmtpEmailSenderService.name,
      );
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';

      this.logger.error(
        `SMTP templated send failed: ${errorMessage}`,
        error instanceof Error ? error.stack : '',
        SmtpEmailSenderService.name,
      );

      response.status = 500;
      response.message = errorMessage;
    }

    return response;
  }

  /**
   * Render a simple HTML version of the email template for local development
   */
  private renderTemplateAsHtml(payload: SendTemplatedEmailRequest): string {
    const recipientName = `${payload.recipient.firstName} ${payload.recipient.lastName}`;
    const agentName =
      `${payload.data?.['agentFirstName'] ?? ''} ${payload.data?.['agentLastName'] ?? ''}`.trim();
    const url = payload.data?.['url'] ?? '';
    const footerDisclosure = this.emailTemplateService.getFooterDisclosure(url);
    const brokerageName = payload.data?.['brokerageName'] ?? '';

    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #0066cc; color: white; padding: 20px; text-align: center; }
    .content { padding: 30px 20px; background-color: #f9f9f9; }
    .button { display: inline-block; padding: 12px 24px; background-color: #0066cc; color: white; text-decoration: none; border-radius: 4px; margin: 20px 0; }
    .footer { padding: 20px; text-align: center; font-size: 12px; color: #666; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>${brokerageName || 'Buyer Agency Agreement'}</h1>
    </div>
    <div class="content">
      <p>Hi ${recipientName},</p>

      <p>${agentName ? `${agentName} has` : 'Your agent has'} shared a Buyer Agency Agreement with you.</p>

      ${url ? `<p><a href="${url}" class="button">View Agreement</a></p>` : ''}

      <p>If you have any questions, please contact ${agentName || 'your agent'}${payload.data?.['agentEmail'] ? ` at ${payload.data['agentEmail']}` : ''}${payload.data?.['agentPhoneNumber'] ? ` or ${payload.data['agentPhoneNumber']}` : ''}.</p>

      <p>Thank you,<br/>
      ${brokerageName || 'The Team'}</p>
    </div>
    <div class="footer">
      <p>${footerDisclosure}</p>
      <p>${footerCopyright}</p>
      <p><small>Template: ${payload.template} (Local Development - SMTP)</small></p>
    </div>
  </div>
</body>
</html>
    `.trim();
  }

  /**
   * Get appropriate subject line for the template
   */
  private getSubjectForTemplate(payload: SendTemplatedEmailRequest): string {
    const agentName =
      `${payload.data?.['agentFirstName'] ?? ''} ${payload.data?.['agentLastName'] ?? ''}`.trim();

    // Simple subject lines for local development
    switch (payload.template) {
      case 'BUYER_ARRIVE_APP_LINK':
        return agentName
          ? `${agentName} shared a Buyer Agency Agreement with you`
          : 'Buyer Agency Agreement';
      case 'BAA_COMPLETED_AGENT_EMAIL':
        return 'Buyer Agency Agreement Completed';
      case 'BAA_COMPLETED_BUYER_EMAIL':
        return 'Your Buyer Agency Agreement is Complete';
      default:
        return 'Email from Arrive (Local Development)';
    }
  }
}
