import { Injectable, UnauthorizedException } from '@nestjs/common';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import * as crypto from 'crypto';

/**
 * Validates webhook signatures from e-signature providers
 * Currently supports DocuSign HMAC-SHA256 validation
 */
@Injectable()
export class WebhookValidatorService {
  private readonly webhookSecret: string;

  constructor(private readonly logger: LoggerService) {
    const tempWebhookSecret = process.env.ESIGN_WEBHOOK_SECRET;

    if (!tempWebhookSecret) {
      this.logger.warn(
        'ESIGN_WEBHOOK_SECRET is not configured. Webhook signature validation will fail.',
        // eslint-disable-next-line prettier/prettier
        WebhookValidatorService.name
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
      this.logger.error(
        'Webhook received without signature header',
        undefined,
        // eslint-disable-next-line prettier/prettier
        WebhookValidatorService.name
      );
      throw new UnauthorizedException('Missing signature header');
    }

    const expectedSignature = this.computeSignature(payload);

    // Debug logging
    this.logger.debug(
      `Received signature: ${signature}`,
      // eslint-disable-next-line prettier/prettier
      WebhookValidatorService.name
    );
    this.logger.debug(
      `Expected signature: ${expectedSignature}`,
      // eslint-disable-next-line prettier/prettier
      WebhookValidatorService.name
    );
    this.logger.debug(
      `Received signature length: ${signature.length}`,
      // eslint-disable-next-line prettier/prettier
      WebhookValidatorService.name
    );
    this.logger.debug(
      `Expected signature length: ${expectedSignature.length}`,
      // eslint-disable-next-line prettier/prettier
      WebhookValidatorService.name
    );
    this.logger.debug(
      `Payload length: ${payload.length}`,
      // eslint-disable-next-line prettier/prettier
        WebhookValidatorService.name
    );
    this.logger.debug(
      `Payload preview: ${payload.substring(0, 100)}...`,
      // eslint-disable-next-line prettier/prettier
      WebhookValidatorService.name
    );
    try {
      // Use timing-safe comparison to prevent timing attacks
      const isValid = crypto.timingSafeEqual(
        Buffer.from(expectedSignature),
        Buffer.from(signature),
      );

      if (!isValid) {
        this.logger.error(
          'Webhook signature validation failed: Signatures do not match',
          undefined,
          // eslint-disable-next-line prettier/prettier
          WebhookValidatorService.name
        );
        throw new UnauthorizedException('Invalid webhook signature');
      }

      this.logger.log(
        'Webhook signature validated successfully',
        // eslint-disable-next-line prettier/prettier
        WebhookValidatorService.name
      );
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }

      // Buffer length mismatch or other error
      if (error instanceof Error) {
        this.logger.error(
          `Webhook signature validation error: ${error instanceof Error ? error.message : String(error)}`,
          error instanceof Error ? error.stack : String(error),
          // eslint-disable-next-line prettier/prettier
          WebhookValidatorService.name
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
    this.logger.debug(
      `### Payload length: ${payload.length}`,
      // eslint-disable-next-line prettier/prettier
      WebhookValidatorService.name
    );
    this.logger.debug(
      `### First 100: ${payload.substring(0, 100)}`,
      // eslint-disable-next-line prettier/prettier
      WebhookValidatorService.name
    );
    this.logger.debug(
      `### Last 100: ${payload.substring(payload.length - 100)}`,
      // eslint-disable-next-line prettier/prettier
      WebhookValidatorService.name
    );
    this.logger.debug(
      `### Ends with newline: ${payload.endsWith('\n')}`,
      // eslint-disable-next-line prettier/prettier
      WebhookValidatorService.name
    );

    return crypto
      .createHmac('sha256', this.webhookSecret)
      .update(payload)
      .digest('base64');
  }
}
