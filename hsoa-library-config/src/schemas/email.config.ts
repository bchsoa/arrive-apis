import {
  IsEmail,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Min,
  MinLength,
} from 'class-validator';
import { ConfigSchema, EnvVar } from './config-schema';
import { IsValue, IsBoolean } from '@hsoa/hsoa-library-commons';

/**
 * Email provider types
 */
export enum EmailProvider {
  SENDGRID = 'sendgrid',
  SMTP = 'smtp',
}

/**
 * Base email configuration
 */
export class EmailConfig extends ConfigSchema {
  @IsEnum(EmailProvider)
  @EnvVar('EMAIL_PROVIDER', EmailProvider.SENDGRID)
  provider: EmailProvider;
}

/**
 * SendGrid configuration
 */
export class SendGridConfig extends EmailConfig {
  @IsValue(EmailProvider.SENDGRID)
  @EnvVar('EMAIL_PROVIDER')
  provider: EmailProvider = EmailProvider.SENDGRID;

  @IsString()
  @EnvVar('SENDGRID_API_KEY')
  apiKey: string;

  @IsEmail()
  @EnvVar('SENDGRID_SENDER_EMAIL') // these should be renamed to EMAIL_SENDER_EMAIL since all providers need them
  declare senderEmail: string;

  @IsString()
  @EnvVar('SENDGRID_SENDER_FIRSTNAME') // these should be renamed to EMAIL_SENDER_FIRSTNAME
  declare senderFirstName: string;

  @IsString()
  @EnvVar('SENDGRID_SENDER_LASTNAME') // these should be renamed to EMAIL_SENDER_LASTNAME
  declare senderLastName: string;

  @IsInt()
  @Min(0)
  @EnvVar('SENDGRID_ARRIVE_UNSUBSCRIBE_GROUP_ID')
  arriveUnsubscribeGroupId: number;

  @IsString()
  @MinLength(2)
  @EnvVar('SENDGRID_BAA_EMAIL_TEMPLATE_ID')
  baaEmailTemplateId: string;

  @IsString()
  @MinLength(2)
  @EnvVar('SENDGRID_BAA_COMPLETED_AGENT_EMAIL_TEMPLATE_ID')
  baaCompletedAgentEmailTemplateId: string;

  @IsString()
  @MinLength(2)
  @EnvVar('SENDGRID_BAA_COMPLETED_BUYER_EMAIL_TEMPLATE_ID')
  baaCompletedBuyerEmailTemplateId: string;
}

/**
 * SMTP configuration (for Mailhog and other SMTP servers)
 */
export class SmtpConfig extends EmailConfig {
  @IsValue(EmailProvider.SMTP)
  @EnvVar('EMAIL_PROVIDER')
  provider: EmailProvider = EmailProvider.SMTP;

  @IsString()
  @EnvVar('SMTP_HOST')
  host: string;

  @IsInt()
  @Min(1)
  @EnvVar('SMTP_PORT')
  port: number;

  @IsBoolean()
  @EnvVar('SMTP_SECURE', false)
  secure: boolean;

  @IsEmail()
  @EnvVar('SMTP_SENDER_EMAIL')
  declare senderEmail: string;

  @IsString()
  @EnvVar('SMTP_SENDER_FIRSTNAME')
  declare senderFirstName: string;

  @IsString()
  @EnvVar('SMTP_SENDER_LASTNAME')
  declare senderLastName: string;

  // Optional authentication
  @IsString()
  @IsOptional()
  @EnvVar('SMTP_USERNAME')
  username?: string;

  @IsString()
  @IsOptional()
  @EnvVar('SMTP_PASSWORD')
  password?: string;
}
