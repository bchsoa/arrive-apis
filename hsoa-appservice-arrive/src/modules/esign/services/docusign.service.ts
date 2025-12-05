/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-return */
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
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
}

@Injectable()
export class DocusignService {
  private apiClient: docusign.ApiClient;

  constructor(private configService: ConfigService) {
    this.apiClient = new docusign.ApiClient();
    const authServer = this.configService.get('esign.docusign.authServer');
    if (authServer) {
      const oauthBasePath = authServer.replace('https://', '');
      this.apiClient.setOAuthBasePath(oauthBasePath);
    }
  }

  private getPrivateKey(): string {
    const base64Key = this.configService.get<string>(
      'esign.docusign.privateKeyBase64',
    );
    if (!base64Key) {
      throw new Error('DocuSign private key not configured');
    }
    return Buffer.from(base64Key, 'base64').toString('utf-8');
  }

  async getAccessToken(): Promise<string> {
    try {
      const integrationKey = this.configService.get<string>(
        'esign.docusign.integrationKey',
      );
      const userId = this.configService.get<string>('esign.docusign.userId');
      const scopes = this.configService.get<string[]>(
        'esign.docusign.scopes',
      ) || ['signature', 'impersonation'];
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
      throw new Error(`DocuSign authentication failed: ${error.message}`);
    }
  }

  async getUserInfo(accessToken: string) {
    try {
      this.apiClient.addDefaultHeader('Authorization', `Bearer ${accessToken}`);
      const userInfo = await this.apiClient.getUserInfo(accessToken);
      return userInfo;
    } catch (error) {
      throw new Error(`Failed to get DocuSign user info: ${error.message}`);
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
    } catch (error) {
      throw new Error(
        `Failed to create DocuSign signing session: ${error.message}`,
      );
    }
  }

  async createDraftEnvelope(options: CreateEnvelopeOptions): Promise<string> {
    try {
      const accessToken = await this.getAccessToken();
      const userInfo = await this.getUserInfo(accessToken);
      const accountId = userInfo.accounts[0].accountId;
      const baseUri = userInfo.accounts[0].baseUri;

      this.apiClient.setBasePath(`${baseUri}/restapi`);
      this.apiClient.addDefaultHeader('Authorization', `Bearer ${accessToken}`);

      const envelopeDefinition = new docusign.EnvelopeDefinition();
      envelopeDefinition.emailSubject = 'Buyer Agency Agreement - Draft';
      envelopeDefinition.status = 'created'; // Draft status
      envelopeDefinition.templateId = options.templateId;

      const templateRole = new docusign.TemplateRole();
      templateRole.email = options.signerEmail;
      templateRole.name = options.signerName;
      templateRole.roleName = options.roleName;

      envelopeDefinition.templateRoles = [templateRole];

      const envelopesApi = new docusign.EnvelopesApi(this.apiClient);
      const envelopeResults = await envelopesApi.createEnvelope(accountId, {
        envelopeDefinition,
      });

      return envelopeResults.envelopeId;
    } catch (error) {
      throw new Error(`Failed to create draft envelope: ${error.message}`);
    }
  }

  async updateDraftEnvelope(
    envelopeId: string,
    signerName: string,
    signerEmail: string,
  ): Promise<void> {
    try {
      const accessToken = await this.getAccessToken();
      const userInfo = await this.getUserInfo(accessToken);
      const accountId = userInfo.accounts[0].accountId;
      const baseUri = userInfo.accounts[0].baseUri;

      this.apiClient.setBasePath(`${baseUri}/restapi`);
      this.apiClient.addDefaultHeader('Authorization', `Bearer ${accessToken}`);

      const envelopesApi = new docusign.EnvelopesApi(this.apiClient);

      // Update recipient information
      const signer = new docusign.Signer();
      signer.email = signerEmail;
      signer.name = signerName;
      signer.recipientId = '1';
      signer.roleName = 'Buyer 1';

      const recipients = new docusign.Recipients();
      recipients.signers = [signer];

      await envelopesApi.updateRecipients(accountId, envelopeId, {
        recipients,
      });
    } catch (error) {
      throw new Error(`Failed to update draft envelope: ${error.message}`);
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
        `Failed to create responsive HTML preview: ${error.message}`,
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
      throw new Error(`Failed to get envelope status: ${error.message}`);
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
}
