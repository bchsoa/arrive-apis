/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable no-useless-catch */
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as docusign from 'docusign-esign';
import {
  DocusignTemplateResponse,
  DocusignTemplateListResponse,
} from '../../agreements/models/output/docusign-template.response';

@Injectable()
export class DocusignTemplateService {
  private apiClient: docusign.ApiClient;

  constructor(private configService: ConfigService) {
    this.apiClient = new docusign.ApiClient();
    const authServer = this.configService.get<string>(
      'esign.docusign.authServer',
      'esign.account.docusign.com',
    );
    this.apiClient.setOAuthBasePath(authServer.replace('https://', ''));
  }

  async listTemplates(): Promise<DocusignTemplateListResponse[]> {
    try {
      const accessToken = await this.getAccessToken();
      const userInfo = await this.getUserInfo(accessToken);
      const accountId = userInfo.accounts[0].accountId;

      this.apiClient.setBasePath(userInfo.accounts[0].baseUri + '/restapi');
      this.apiClient.addDefaultHeader('Authorization', `Bearer ${accessToken}`);

      const templatesApi = new docusign.TemplatesApi(this.apiClient);
      const result = await templatesApi.listTemplates(accountId);

      return (result.envelopeTemplates || []).map((template) => ({
        templateId: template.templateId,
        name: template.name,
        description: template.description,
        created: template.created,
        lastModified: template.lastModified,
        shared: template.shared,
        folderId: template.folderId,
        folderName: template.folderName,
      }));
    } catch (error) {
      throw error;
    }
  }

  async getTemplate(templateId: string): Promise<DocusignTemplateResponse> {
    try {
      const accessToken = await this.getAccessToken();
      const userInfo = await this.getUserInfo(accessToken);
      const accountId = userInfo.accounts[0].accountId;

      this.apiClient.setBasePath(userInfo.accounts[0].baseUri + '/restapi');
      this.apiClient.addDefaultHeader('Authorization', `Bearer ${accessToken}`);

      const templatesApi = new docusign.TemplatesApi(this.apiClient);
      const template = await templatesApi.get(accountId, templateId);

      return {
        templateId: template.templateId,
        name: template.name,
        description: template.description,
        created: template.created,
        lastModified: template.lastModified,
        documents: template.documents,
        recipients: template.recipients,
        customFields: template.customFields,
      };
    } catch (error) {
      throw error;
    }
  }

  private async getAccessToken(): Promise<string> {
    const integrationKey = this.configService.get<string>(
      'esign.docusign.integrationKey',
    );
    const userId = this.configService.get<string>('esign.docusign.userId');
    const scopes = ['signature', 'impersonation'];
    const privateKey = this.getPrivateKey();

    try {
      const results = await this.apiClient.requestJWTUserToken(
        integrationKey,
        userId,
        scopes,
        privateKey,
        3600,
      );

      return results.body.access_token;
    } catch (error) {
      throw new Error('DocuSign authentication failed');
    }
  }

  private async getUserInfo(accessToken: string): Promise<any> {
    this.apiClient.addDefaultHeader('Authorization', `Bearer ${accessToken}`);
    return await this.apiClient.getUserInfo(accessToken);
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
}
