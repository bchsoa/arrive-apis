/**
 * Webhook operations for processing e-signature provider webhooks
 */

import { ProcessDocusignWebhookRequest } from './input/process.docusign-webhook.request';

export abstract class WebhookOperations {
  /**
   * Process a DocuSign webhook event
   * Handles validation, deduplications, and business logic
   * @param payload - The webhook payload from DocuSign
   */
  abstract processDocusignWebhook(
    payload: ProcessDocusignWebhookRequest,
  ): Promise<void>;
}
