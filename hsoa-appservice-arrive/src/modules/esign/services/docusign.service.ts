/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-return */
import { Injectable } from '@nestjs/common';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import { ConfigService, DocuSignConfig } from '@hsoa/hsoa-library-config';
import * as docusign from 'docusign-esign';

export interface DocusignSigningSession {
  envelopeId: string;
  signingUrl: string;
  expiresAt: Date;
}

export interface CreateEnvelopeOptions {
  signerEmail: string;
  signerName: string;
  signerClientUserId: string;
  roleName: string;
  templateId: string;
  returnUrl: string;
  firstName?: string;
  lastName?: string;
  /** Origin URL for DocuSign JS embedded signing (frameAncestors/messageOrigins) */
  origin?: string;
}

export interface TabValue {
  tabLabel: string;
  value: string;
  locked?: boolean;
}

export interface SignerTabs {
  textTabs?: TabValue[];
  numberTabs?: TabValue[];
  companyTabs?: TabValue[];
}

export interface EnvelopeSigner {
  email: string;
  name: string;
  roleName: string;
  clientUserId: string;
  tabs?: SignerTabs;
}

export interface CreateDraftEnvelopeOptions {
  templateId: string;
  signers: EnvelopeSigner[];
  emailSubject?: string;
}

/**
 * Mapping of DocuSign error codes to user-friendly error messages.
 * These error codes come from the DocuSign API error responses.
 */
const DOCUSIGN_ERROR_MESSAGES: Record<string, string> = {
  RECIPIENT_NOT_IN_SEQUENCE:
    'Cannot generate signing URL - You are not next in signing order. Please ensure all previous signers have completed their signatures.',
  ENVELOPE_CANNOT_CORRECT_INVALID_STATE:
    'The envelope is in a state that cannot be modified. It may have already been completed or voided.',
  INVALID_EMAIL_ADDRESS_FOR_RECIPIENT:
    'The recipient email address is invalid. Please verify the email address and try again.',
  ACCOUNT_LACKS_PERMISSIONS:
    'Your DocuSign account does not have permission to perform this action. Please contact your administrator.',
  ENVELOPE_DOES_NOT_EXIST: 'The requested envelope does not exist.',
  RECIPIENT_DOES_NOT_EXIST:
    'The specified recipient does not exist in this envelope.',
  ENVELOPE_IS_NOT_READY_FOR_SIGNING:
    'The envelope is not ready for signing. Please ensure the envelope has been sent.',
  INVALID_TOKEN_FORMAT: 'The signing token format is invalid.',
  TOKEN_HAS_EXPIRED:
    'The signing session has expired. Please request a new signing URL.',
  ENVELOPE_HAS_BEEN_DELETED:
    'The envelope has been deleted and cannot be accessed.',
  USER_AUTHENTICATION_FAILED:
    'Failed to authenticate with DocuSign. Please contact support.',
} as const;

@Injectable()
export class DocusignService {
  private apiClient: docusign.ApiClient;
  private docusignConfig: DocuSignConfig;

  constructor(
    private configService: ConfigService,
    private readonly logger: LoggerService,
  ) {
    this.docusignConfig = this.configService.getDocuSignConfig('arrive');
    this.apiClient = new docusign.ApiClient();
    const authServer =
      this.docusignConfig.authServer || 'https://account-d.docusign.com';
    const oauthBasePath = authServer.replace('https://', '');
    this.apiClient.setOAuthBasePath(oauthBasePath);
  }

  /**
   * Extracts the DocuSign error code from an error response and returns a user-friendly message.
   * Falls back to the original error message if no mapping is found.
   */
  private getDocuSignErrorMessage(error: unknown): {
    userMessage: string;
    errorCode?: string;
    originalMessage: string;
  } {
    // Extract error body from various possible locations
    const errorBody =
      (error as any)?.response?.body ||
      (error as any)?.response?.data ||
      (error as any)?.body;

    // Extract error code if present
    const errorCode = errorBody?.errorCode as string | undefined;

    // Get original message
    const originalMessage =
      errorBody?.message ||
      (error instanceof Error ? error.message : String(error));

    // Look up user-friendly message
    const userMessage = errorCode
      ? DOCUSIGN_ERROR_MESSAGES[errorCode] || originalMessage
      : originalMessage;

    return {
      userMessage,
      errorCode,
      originalMessage,
    };
  }

  private getPrivateKey(): string {
    const base64Key = this.docusignConfig.privateKeyBase64;
    if (!base64Key) {
      throw new Error('DocuSign private key not configured');
    }
    return Buffer.from(base64Key, 'base64').toString('utf-8');
  }

  async getAccessToken(): Promise<string> {
    try {
      const integrationKey = this.docusignConfig.integrationKey;
      const userId = this.docusignConfig.userId;
      const scopes = this.docusignConfig.scopes;
      const privateKey = this.getPrivateKey();

      const results = await this.apiClient.requestJWTUserToken(
        integrationKey,
        userId,
        scopes,
        privateKey,
        3600,
      );

      return results.body.access_token;
    } catch (error) {
      throw new Error(
        `DocuSign authentication failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  async getUserInfo(accessToken: string) {
    try {
      this.apiClient.addDefaultHeader('Authorization', `Bearer ${accessToken}`);
      const userInfo = await this.apiClient.getUserInfo(accessToken);
      return userInfo;
    } catch (error) {
      throw new Error(
        `Failed to get DocuSign user info: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  async createEmbeddedSigningSession(
    options: CreateEnvelopeOptions,
  ): Promise<DocusignSigningSession> {
    try {
      const accessToken = await this.getAccessToken();
      const userInfo = await this.getUserInfo(accessToken);
      const accountId = userInfo.accounts[0].accountId;
      const baseUri = userInfo.accounts[0].baseUri;

      this.apiClient.setBasePath(`${baseUri}/restapi`);
      this.apiClient.addDefaultHeader('Authorization', `Bearer ${accessToken}`);

      const envelopeDefinition = new docusign.EnvelopeDefinition();
      envelopeDefinition.emailSubject =
        'Please sign your Buyer Agency Agreement';
      envelopeDefinition.status = 'sent';
      envelopeDefinition.templateId = options.templateId;

      const templateRole = new docusign.TemplateRole();
      templateRole.email = options.signerEmail;
      templateRole.name = options.signerName;
      templateRole.clientUserId = options.signerClientUserId;
      templateRole.roleName = options.roleName;

      // Pre-fill firstName and lastName tabs if provided
      if (options.firstName || options.lastName) {
        const tabs = new docusign.Tabs();
        const textTabs: docusign.Text[] = [];

        if (options.firstName) {
          const firstNameTab = new docusign.Text();
          firstNameTab.tabLabel = 'firstName';
          firstNameTab.value = options.firstName;
          textTabs.push(firstNameTab);
        }

        if (options.lastName) {
          const lastNameTab = new docusign.Text();
          lastNameTab.tabLabel = 'lastName';
          lastNameTab.value = options.lastName;
          textTabs.push(lastNameTab);
        }

        if (textTabs.length > 0) {
          tabs.textTabs = textTabs;
          templateRole.tabs = tabs;
        }
      }

      envelopeDefinition.templateRoles = [templateRole];

      const envelopesApi = new docusign.EnvelopesApi(this.apiClient);

      const envelopeResults = await envelopesApi.createEnvelope(accountId, {
        envelopeDefinition,
      });

      const viewRequest = new docusign.RecipientViewRequest();
      viewRequest.returnUrl = options.returnUrl;
      viewRequest.authenticationMethod = 'none';
      viewRequest.email = options.signerEmail;
      viewRequest.userName = options.signerName;
      viewRequest.clientUserId = options.signerClientUserId;

      // Configure for DocuSign JS embedded signing (focused view)
      // See: https://www.docusign.com/blog/developers/15-minutes-to-better-ux-enhancing-embedded-signing-focused-view
      //
      // frameAncestors must include:
      //   1. Your application's origin (e.g., http://localhost:59334)
      //   2. DocuSign's apps domain (apps-d.docusign.com for demo, apps.docusign.com for prod)
      //
      // messageOrigins must be ONLY DocuSign's apps domain (for cross-frame event communication)
      //
      // DocuSign JS focused view uses nested iframes:
      //   Your app → apps-d.docusign.com → demo.docusign.net
      if (options.origin) {
        // Determine if we're in demo or production based on config
        const authServer = this.docusignConfig.authServer || '';
        const isDemo =
          authServer.includes('account-d.docusign.com') ||
          authServer.includes('demo') ||
          !authServer; // Default to demo if not configured

        const docusignAppsDomain = isDemo
          ? 'https://apps-d.docusign.com'
          : 'https://apps.docusign.com';

        this.logger.info(
          `[DocuSign] Environment: ${isDemo ? 'demo' : 'production'}`,
          DocusignService.name,
        );
        this.logger.info(
          `[DocuSign] Setting frameAncestors: [${options.origin}, ${docusignAppsDomain}]`,
          DocusignService.name,
        );
        this.logger.info(
          `[DocuSign] Setting messageOrigins: [${docusignAppsDomain}]`,
          DocusignService.name,
        );

        viewRequest.frameAncestors = [options.origin, docusignAppsDomain];
        viewRequest.messageOrigins = [docusignAppsDomain];
      }

      const recipientView = await envelopesApi.createRecipientView(
        accountId,
        envelopeResults.envelopeId,
        {
          recipientViewRequest: viewRequest,
        },
      );

      return {
        envelopeId: envelopeResults.envelopeId,
        signingUrl: recipientView.url,
        // placeholder expiry time (DocuSign does not provide this directly)
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      };
    } catch (error: unknown) {
      const { userMessage, errorCode, originalMessage } =
        this.getDocuSignErrorMessage(error);
      const status = (error as any)?.response?.status || (error as any)?.status;
      const errorBody =
        (error as any)?.response?.body ||
        (error as any)?.response?.data ||
        (error as any)?.body;

      // Log with error code if present
      const logMessage = errorCode
        ? `DocuSign API Error [${errorCode}]: ${originalMessage}, status: ${status}, body: ${JSON.stringify(errorBody)}`
        : `DocuSign API Error: ${originalMessage}, status: ${status}, body: ${JSON.stringify(errorBody)}`;

      this.logger.error(
        logMessage,
        error instanceof Error ? error.stack : undefined,
        DocusignService.name,
      );

      // Throw with user-friendly message
      throw new Error(
        `Failed to create DocuSign signing session: ${userMessage}`,
      );
    }
  }

  async createDraftEnvelope(
    options: CreateDraftEnvelopeOptions,
  ): Promise<string> {
    try {
      const accessToken = await this.getAccessToken();
      const userInfo = await this.getUserInfo(accessToken);
      const accountId = userInfo.accounts[0].accountId;
      const baseUri = userInfo.accounts[0].baseUri;

      this.apiClient.setBasePath(`${baseUri}/restapi`);
      this.apiClient.addDefaultHeader('Authorization', `Bearer ${accessToken}`);

      const envelopeDefinition = new docusign.EnvelopeDefinition();
      envelopeDefinition.emailSubject =
        options.emailSubject || 'Buyer Agency Agreement';
      envelopeDefinition.status = 'created'; // Draft - will be sent when signing is initiated
      envelopeDefinition.templateId = options.templateId;

      // Map all signers to their template roles with tabs
      const templateRoles = options.signers.map((signer) => {
        const templateRole = new docusign.TemplateRole();
        templateRole.email = signer.email;
        templateRole.name = signer.name;
        templateRole.roleName = signer.roleName;
        templateRole.clientUserId = signer.clientUserId; // For embedded signing

        // Add pre-filled tabs if provided
        if (signer.tabs) {
          const tabs: any = {};

          if (signer.tabs.textTabs && signer.tabs.textTabs.length > 0) {
            tabs.textTabs = signer.tabs.textTabs.map((tab) => ({
              tabLabel: tab.tabLabel,
              value: tab.value,
              locked: tab.locked !== false ? 'true' : 'false', // Default to locked
            }));
          }

          if (signer.tabs.numberTabs && signer.tabs.numberTabs.length > 0) {
            tabs.numberTabs = signer.tabs.numberTabs.map((tab) => ({
              tabLabel: tab.tabLabel,
              value: tab.value,
              locked: tab.locked !== false ? 'true' : 'false', // Default to locked
            }));
          }

          if (signer.tabs.companyTabs && signer.tabs.companyTabs.length > 0) {
            tabs.companyTabs = signer.tabs.companyTabs.map((tab) => ({
              tabLabel: tab.tabLabel,
              value: tab.value,
              locked: tab.locked !== false ? 'true' : 'false', // Default to locked
            }));
          }

          if (Object.keys(tabs as Record<string, unknown>).length > 0) {
            templateRole.tabs = tabs;
            const tabCount =
              (signer.tabs.textTabs?.length || 0) +
              (signer.tabs.numberTabs?.length || 0) +
              (signer.tabs.companyTabs?.length || 0);
            this.logger.info(
              `[DocuSign] Adding ${tabCount} pre-filled tab(s) for ${signer.roleName}: ${JSON.stringify(tabs, null, 2)}`,
              DocusignService.name,
            );
          }
        }

        return templateRole;
      });

      envelopeDefinition.templateRoles = templateRoles;

      this.logger.info(
        `[DocuSign] Creating draft envelope with ${templateRoles.length} signer(s): ${templateRoles.map((r) => `${r.roleName}: ${r.email}`).join(', ')}`,
        DocusignService.name,
      );

      const envelopesApi = new docusign.EnvelopesApi(this.apiClient);
      const envelopeResults = await envelopesApi.createEnvelope(accountId, {
        envelopeDefinition,
      });

      // Debug: List recipients and their tabs to verify what DocuSign received
      try {
        const recipients = await envelopesApi.listRecipients(
          accountId,
          envelopeResults.envelopeId,
        );
        const logJson = JSON.stringify(
          recipients.signers?.map((s) => ({
            recipientId: s.recipientId,
            roleName: s.roleName,
            email: s.email,
          })),
          null,
          2,
        );
        this.logger.info(
          `[DocuSign] DEBUG - Recipients after creation: ${logJson}`,
          DocusignService.name,
        );

        // List tabs for all recipients with FULL details
        for (const recipient of recipients.signers || []) {
          const recipientTabs = await envelopesApi.listTabs(
            accountId,
            envelopeResults.envelopeId,
            recipient.recipientId,
          );
          this.logger.info(
            `[DocuSign] DEBUG - ${recipient.roleName} (recipientId: ${recipient.recipientId}) textTabs:`,
            DocusignService.name,
          );
          // Log full tab details including position
          for (const tab of recipientTabs.textTabs || []) {
            this.logger.info(
              `    ${tab.tabLabel}: value="${tab.value}" locked=${tab.locked} page=${tab.pageNumber} x=${tab.xPosition} y=${tab.yPosition} tabId=${tab.tabId}`,
              DocusignService.name,
            );
          }
        }
      } catch (debugError: unknown) {
        this.logger.error(
          '[DocuSign] DEBUG - Failed to list tabs:',
          debugError instanceof Error ? debugError.stack : String(debugError),
          DocusignService.name,
        );
      }

      return envelopeResults.envelopeId;
    } catch (error) {
      throw new Error(
        `Failed to create draft envelope: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /**
   * Set prefill tabs (sender's tabs / gray tabs) on a draft envelope.
   * These are document-level tabs NOT associated with any recipient.
   * Must be called AFTER createDraftEnvelope and BEFORE sending.
   */
  async setPrefillTabs(
    envelopeId: string,
    documentId: string,
    prefillValues: { tabLabel: string; value: string }[],
  ): Promise<void> {
    try {
      const accessToken = await this.getAccessToken();
      const userInfo = await this.getUserInfo(accessToken);
      const accountId = userInfo.accounts[0].accountId;
      const baseUri = userInfo.accounts[0].baseUri;

      this.apiClient.setBasePath(`${baseUri}/restapi`);
      this.apiClient.addDefaultHeader('Authorization', `Bearer ${accessToken}`);

      const envelopesApi = new docusign.EnvelopesApi(this.apiClient);

      // Get existing document tabs to find the prefill tabs and their positions
      const existingTabs = await envelopesApi.getDocumentTabs(
        accountId,
        envelopeId,
        documentId,
      );

      this.logger.info(
        `[DocuSign] Existing prefill tabs: ${JSON.stringify(existingTabs.prefillTabs, null, 2)}`,
        DocusignService.name,
      );

      // Build updated prefill tabs with values
      const updatedTextTabs: any[] = [];
      for (const existingTab of existingTabs.prefillTabs?.textTabs || []) {
        const matchingValue = prefillValues.find(
          (v) => v.tabLabel === existingTab.tabLabel,
        );
        if (matchingValue) {
          updatedTextTabs.push({
            ...existingTab,
            value: matchingValue.value,
          });
          this.logger.info(
            `[DocuSign] Setting prefill tab "${existingTab.tabLabel}" = "${matchingValue.value}"`,
            DocusignService.name,
          );
        }
      }

      if (updatedTextTabs.length > 0) {
        const tabs = {
          prefillTabs: {
            textTabs: updatedTextTabs,
          },
        };

        await envelopesApi.updateDocumentTabs(
          accountId,
          envelopeId,
          documentId,
          { tabs },
        );
        this.logger.info(
          `[DocuSign] Updated ${updatedTextTabs.length} prefill tabs`,
          DocusignService.name,
        );
      }
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      this.logger.error(
        `[DocuSign] Failed to set prefill tabs: ${errorMessage}`,
        error instanceof Error ? error.stack : undefined,
        DocusignService.name,
      );
      throw new Error(`Failed to set prefill tabs: ${errorMessage}`);
    }
  }

  async createResponsiveHtmlPreview(
    envelopeId: string,
    documentId: string = '1',
  ): Promise<string> {
    try {
      const accessToken = await this.getAccessToken();
      const userInfo = await this.getUserInfo(accessToken);
      const accountId = userInfo.accounts[0].accountId;
      const baseUri = userInfo.accounts[0].baseUri;

      this.apiClient.setBasePath(`${baseUri}/restapi`);
      this.apiClient.addDefaultHeader('Authorization', `Bearer ${accessToken}`);

      const envelopesApi = new docusign.EnvelopesApi(this.apiClient);

      // Create responsive HTML preview
      const htmlDefinitions = new docusign.DocumentHtmlDefinition();
      htmlDefinitions.documentId = documentId;

      const result = await envelopesApi.createResponsiveHtmlPreview(
        accountId,
        envelopeId,
        {
          documentHtmlDefinition: htmlDefinitions,
        },
      );

      return result.htmlDefinitions[0];
    } catch (error) {
      throw new Error(
        `Failed to create responsive HTML preview: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  async getEnvelopeStatus(envelopeId: string): Promise<any> {
    try {
      const accessToken = await this.getAccessToken();
      const userInfo = await this.getUserInfo(accessToken);
      const accountId = userInfo.accounts[0].accountId;
      const baseUri = userInfo.accounts[0].baseUri;

      this.apiClient.setBasePath(`${baseUri}/restapi`);
      this.apiClient.addDefaultHeader('Authorization', `Bearer ${accessToken}`);

      const envelopesApi = new docusign.EnvelopesApi(this.apiClient);
      const envelope = await envelopesApi.getEnvelope(accountId, envelopeId);

      return envelope;
    } catch (error) {
      throw new Error(
        `Failed to get envelope status: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  async listRecipients(envelopeId: string): Promise<any> {
    try {
      const accessToken = await this.getAccessToken();
      const userInfo = await this.getUserInfo(accessToken);
      const accountId = userInfo.accounts[0].accountId;
      const baseUri = userInfo.accounts[0].baseUri;

      this.apiClient.setBasePath(`${baseUri}/restapi`);
      this.apiClient.addDefaultHeader('Authorization', `Bearer ${accessToken}`);

      const envelopesApi = new docusign.EnvelopesApi(this.apiClient);
      const recipients = await envelopesApi.listRecipients(
        accountId,
        envelopeId,
      );

      return recipients;
    } catch (error: unknown) {
      const { userMessage, errorCode, originalMessage } =
        this.getDocuSignErrorMessage(error);
      const status = (error as any)?.response?.status || (error as any)?.status;
      const errorBody =
        (error as any)?.response?.body ||
        (error as any)?.response?.data ||
        (error as any)?.body;

      // Log with error code if present
      const logMessage = errorCode
        ? `DocuSign listRecipients Error [${errorCode}]: ${originalMessage}, status: ${status}, body: ${JSON.stringify(errorBody)}`
        : `DocuSign listRecipients Error: ${originalMessage}, status: ${status}, body: ${JSON.stringify(errorBody)}`;

      this.logger.error(
        logMessage,
        error instanceof Error ? error.stack : undefined,
        DocusignService.name,
      );

      // Throw with user-friendly message
      throw new Error(`${userMessage}`);
    }
  }

  /**
   * Debug method to list all tabs for a recipient in an envelope
   * This helps verify what DocuSign actually received after envelope creation
   */
  async listRecipientTabs(
    envelopeId: string,
    recipientId: string,
  ): Promise<any> {
    try {
      const accessToken = await this.getAccessToken();
      const userInfo = await this.getUserInfo(accessToken);
      const accountId = userInfo.accounts[0].accountId;
      const baseUri = userInfo.accounts[0].baseUri;

      this.apiClient.setBasePath(`${baseUri}/restapi`);
      this.apiClient.addDefaultHeader('Authorization', `Bearer ${accessToken}`);

      const envelopesApi = new docusign.EnvelopesApi(this.apiClient);
      const tabs = await envelopesApi.listTabs(
        accountId,
        envelopeId,
        recipientId,
      );

      return tabs;
    } catch (error) {
      throw new Error(
        `Failed to list recipient tabs: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  async getDocument(
    envelopeId: string,
    documentId: string = 'combined',
  ): Promise<Buffer> {
    try {
      const accessToken = await this.getAccessToken();
      const userInfo = await this.getUserInfo(accessToken);
      const accountId = userInfo.accounts[0].accountId;
      const baseUri = userInfo.accounts[0].baseUri;

      this.apiClient.setBasePath(`${baseUri}/restapi`);
      this.apiClient.addDefaultHeader('Authorization', `Bearer ${accessToken}`);

      const envelopesApi = new docusign.EnvelopesApi(this.apiClient);

      // Use 'combined' to get all documents as a single PDF
      // Correct parameter order: accountId, envelopeId, documentId
      const document = await envelopesApi.getDocument(
        accountId,
        envelopeId,
        documentId,
      );

      return Buffer.from(document);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      throw new Error(`Failed to download document: ${errorMessage}`);
    }
  }

  /**
   * Create an embedded signing session for an existing envelope.
   * Unlike createEmbeddedSigningSession, this does NOT create a new envelope.
   * Used when the envelope already exists (created at transaction creation time).
   */
  async createSigningSessionForEnvelope(options: {
    envelopeId: string;
    signerEmail: string;
    signerName: string;
    signerClientUserId: string;
    returnUrl: string;
    origin?: string;
  }): Promise<{ signingUrl: string; expiresAt: Date }> {
    try {
      const accessToken = await this.getAccessToken();
      const userInfo = await this.getUserInfo(accessToken);
      const accountId = userInfo.accounts[0].accountId;
      const baseUri = userInfo.accounts[0].baseUri;

      this.apiClient.setBasePath(`${baseUri}/restapi`);
      this.apiClient.addDefaultHeader('Authorization', `Bearer ${accessToken}`);

      const envelopesApi = new docusign.EnvelopesApi(this.apiClient);

      // First, update the envelope status to 'sent' if it's still in 'created' status
      // This is required before creating a recipient view
      const envelope = await envelopesApi.getEnvelope(
        accountId,
        options.envelopeId,
      );

      // List all recipients in the envelope
      const recipients = await envelopesApi.listRecipients(
        accountId,
        options.envelopeId,
      );
      this.logger.info(
        `[DocuSign] Envelope recipients: ${JSON.stringify(recipients.signers, null, 2)}`,
        DocusignService.name,
      );
      this.logger.info(
        `[DocuSign] Looking for signer with clientUserId: ${options.signerClientUserId}`,
        DocusignService.name,
      );

      // Find the recipient by clientUserId to get their exact name/email as stored in DocuSign
      const matchingRecipient = (recipients.signers || []).find(
        (signer) => signer.clientUserId === options.signerClientUserId,
      );

      if (!matchingRecipient) {
        throw new Error(
          `Recipient with clientUserId ${options.signerClientUserId} not found in envelope`,
        );
      }

      this.logger.info(
        `[DocuSign] Found matching recipient: ${matchingRecipient.name} (${matchingRecipient.email}), clientUserId: ${matchingRecipient.clientUserId}`,
        DocusignService.name,
      );

      // Delete any recipients with empty emails (unfilled template roles)
      // DocuSign won't allow sending an envelope with invalid recipients
      const emptyRecipients = (recipients.signers || []).filter(
        (signer) => !signer.email || signer.email.trim() === '',
      );

      for (const emptyRecipient of emptyRecipients) {
        this.logger.info(
          `[DocuSign] Removing unfilled recipient: ${emptyRecipient.roleName} (recipientId: ${emptyRecipient.recipientId})`,
          DocusignService.name,
        );
        await envelopesApi.deleteRecipient(
          accountId,
          options.envelopeId,
          emptyRecipient.recipientId,
        );
      }

      if (envelope.status === 'created') {
        this.logger.info(
          '[DocuSign] Updating envelope status to sent...',
          DocusignService.name,
        );
        try {
          await envelopesApi.update(accountId, options.envelopeId, {
            envelope: { status: 'sent' },
          });
          this.logger.info(
            '[DocuSign] Envelope status updated to sent',
            DocusignService.name,
          );
        } catch (updateError: unknown) {
          const errorDetails =
            (updateError as any)?.response?.body ||
            (updateError instanceof Error
              ? updateError.message
              : String(updateError));
          this.logger.error(
            `[DocuSign] Failed to update envelope status: ${JSON.stringify(errorDetails)}`,
            updateError instanceof Error ? updateError.stack : undefined,
            DocusignService.name,
          );
          throw updateError;
        }
      } else {
        this.logger.info(
          `[DocuSign] Envelope already in '${envelope.status}' status`,
          DocusignService.name,
        );
      }

      this.logger.info(
        '[DocuSign] Creating recipient view...',
        DocusignService.name,
      );
      const viewRequest = new docusign.RecipientViewRequest();
      viewRequest.returnUrl = options.returnUrl;
      viewRequest.authenticationMethod = 'none';
      // Use the exact email/name from the envelope to ensure they match
      viewRequest.email = matchingRecipient.email;
      viewRequest.userName = matchingRecipient.name;
      viewRequest.clientUserId = matchingRecipient.clientUserId;

      // Configure for DocuSign JS embedded signing (focused view)
      if (options.origin) {
        const authServer = this.docusignConfig.authServer || '';
        const isDemo =
          authServer.includes('account-d.docusign.com') ||
          authServer.includes('demo') ||
          !authServer;

        const docusignAppsDomain = isDemo
          ? 'https://apps-d.docusign.com'
          : 'https://apps.docusign.com';

        viewRequest.frameAncestors = [options.origin, docusignAppsDomain];
        viewRequest.messageOrigins = [docusignAppsDomain];
      }

      const recipientView = await envelopesApi.createRecipientView(
        accountId,
        options.envelopeId,
        { recipientViewRequest: viewRequest },
      );

      return {
        signingUrl: recipientView.url,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000), // 5 min placeholder
      };
    } catch (error: unknown) {
      const { userMessage, errorCode, originalMessage } =
        this.getDocuSignErrorMessage(error);
      const status = (error as any)?.response?.status || (error as any)?.status;
      const errorBody =
        (error as any)?.response?.body ||
        (error as any)?.response?.data ||
        (error as any)?.body;

      // Log with error code if present
      const logMessage = errorCode
        ? `DocuSign createSigningSessionForEnvelope Error [${errorCode}]: ${originalMessage}, status: ${status}, body: ${JSON.stringify(errorBody)}`
        : `DocuSign createSigningSessionForEnvelope Error: ${originalMessage}, status: ${status}, body: ${JSON.stringify(errorBody)}`;

      this.logger.error(
        logMessage,
        error instanceof Error ? error.stack : undefined,
        DocusignService.name,
      );

      // Throw with user-friendly message
      throw new Error(`${userMessage}`);
    }
  }

  /**
   * List all documents in an envelope with their metadata (name, page count).
   * Used for displaying document preview information to users.
   */
  async listDocuments(
    envelopeId: string,
  ): Promise<{ documentId: string; name: string; pageCount: number }[]> {
    try {
      const accessToken = await this.getAccessToken();
      const userInfo = await this.getUserInfo(accessToken);
      const accountId = userInfo.accounts[0].accountId;
      const baseUri = userInfo.accounts[0].baseUri;

      this.apiClient.setBasePath(`${baseUri}/restapi`);
      this.apiClient.addDefaultHeader('Authorization', `Bearer ${accessToken}`);

      const envelopesApi = new docusign.EnvelopesApi(this.apiClient);
      this.logger.info(
        `[DocuSign] listDocuments: Fetching for envelope ${envelopeId}`,
        DocusignService.name,
      );
      const documentsResponse = await envelopesApi.listDocuments(
        accountId,
        envelopeId,
      );

      this.logger.info(
        `[DocuSign] listDocuments: Raw response: ${JSON.stringify(documentsResponse, null, 2)}`,
        DocusignService.name,
      );

      const docs = (documentsResponse.envelopeDocuments || [])
        .filter((doc) => doc.documentId !== 'certificate') // Exclude signing certificate
        .map((doc) => ({
          documentId: doc.documentId,
          name: doc.name,
          // pages is an array of page objects, not a count string
          pageCount: Array.isArray(doc.pages) ? doc.pages.length : 0,
        }));

      this.logger.info(
        `[DocuSign] listDocuments: Returning ${docs.length} document(s)`,
        DocusignService.name,
      );
      return docs;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      this.logger.error(
        `[DocuSign] listDocuments: Error - ${errorMessage}`,
        error instanceof Error ? error.stack : undefined,
        DocusignService.name,
      );
      throw new Error(`Failed to list documents: ${errorMessage}`);
    }
  }
}
