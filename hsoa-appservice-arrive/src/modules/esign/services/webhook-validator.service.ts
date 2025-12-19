import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import * as crypto from 'crypto';

/**
 * Validates webhook signatures from e-signature providers
 * Currently supports DocuSign HMAC-SHA256 validation
 */
@Injectable()
export class WebhookValidatorService {
  private readonly logger = new Logger(WebhookValidatorService.name);
  private readonly webhookSecret: string;

  constructor() {
    const tempWebhookSecret = process.env.ESIGN_WEBHOOK_SECRET;

    if (!tempWebhookSecret) {
      this.logger.warn(
        'ESIGN_WEBHOOK_SECRET is not configured. Webhook signature validation will fail.',
      );
      this.webhookSecret = '';
    } else {
      this.webhookSecret = tempWebhookSecret;
    }
  }

  /**
   * Validates webhook HMAC signature
   * @param payload - Raw request body as string
   * @param signature - Value from X-DocuSign-Signature-1 header (or provider-specific header)
   * @throws UnauthorizedException if signature is invalid
   */
  validateSignature(payload: string, signature: string): void {
    if (!signature) {
      this.logger.error('Webhook received without signature header');
      throw new UnauthorizedException('Missing signature header');
    }

    const expectedSignature = this.computeSignature(payload);

    // Debug logging
    this.logger.debug(`Received signature: ${signature}`);
    this.logger.debug(`Expected signature: ${expectedSignature}`);
    this.logger.debug(`Received signature length: ${signature.length}`);
    this.logger.debug(`Expected signature length: ${expectedSignature.length}`);
    this.logger.debug(`Payload length: ${payload.length}`);
    this.logger.debug(`Payload preview: ${payload.substring(0, 100)}...`);

    try {
      // Use timing-safe comparison to prevent timing attacks
      const isValid = crypto.timingSafeEqual(
        Buffer.from(expectedSignature),
        Buffer.from(signature),
      );

      if (!isValid) {
        this.logger.error('Webhook signature validation failed');
        this.logger.error('Signatures do not match');
        throw new UnauthorizedException('Invalid webhook signature');
      }

      this.logger.log('Webhook signature validated successfully');
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }

      // Buffer length mismatch or other error
      if (error instanceof Error) {
        this.logger.error(
          `Webhook signature validation error: ${error.message}`,
        );
      }
      throw new UnauthorizedException('Invalid webhook signature');
    }
  }

  /**
   * Compute HMAC-SHA256 signature for payload
   * @param payload - payload needing signature
   * @private
   */
  private computeSignature(payload: string): string {
    this.logger.debug(`### Payload length: ${payload.length}`);
    this.logger.debug(`### First 100: ${payload.substring(0, 100)}`);
    this.logger.debug(
      `### Last 100: ${payload.substring(payload.length - 100)}`,
    );
    this.logger.debug(`### Ends with newline: ${payload.endsWith('\n')}`);

    return crypto
      .createHmac('sha256', this.webhookSecret)
      .update(payload)
      .digest('base64');
  }
}
