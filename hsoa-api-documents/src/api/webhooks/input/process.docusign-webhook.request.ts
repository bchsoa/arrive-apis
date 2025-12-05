/**
 * E-signature provider webhook payload structure
 * Currently supports DocuSign format
 * @see https://developers.docusign.com/docs/esign-rest-api/reference/connect/
 */

import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsObject, IsString } from 'class-validator';
import { EnvelopeSummary } from '../envelope-summary.model';

export class ProcessDocusignWebhookRequest {
  @ApiProperty({ description: 'Event type', example: 'envelope-completed' })
  @IsString()
  event!: string;

  @ApiProperty({ description: 'API version', example: 'v2.1' })
  @IsString()
  apiVersion!: string;

  @ApiProperty({ description: 'URI for the webhook' })
  @IsString()
  uri!: string;

  @ApiProperty({ description: 'Number of retry attempts', example: 0 })
  @IsNumber()
  retryCount!: number;

  @ApiProperty({
    description: 'When thE webhook was generated (ISO 8601)',
    example: 0,
  })
  @IsString()
  generatedDateTime!: string;

  @ApiProperty({ description: 'Envelope data and metadata' })
  @IsObject()
  data!: {
    accountId: string;
    userId: string;
    envelopeSummary: EnvelopeSummary;
  };
}
