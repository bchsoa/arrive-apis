/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-return */
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService, DocuSignConfig } from '@hsoa/hsoa-library-config';
import { StorageProvider } from '@hsoa/hsoa-library-storage';
import { validate } from 'class-validator';
import * as docusign from 'docusign-esign';
import {
  CreateDocumentStorageRequest,
  CreateDocumentStorageResponse,
  GetDocumentStoragesResponse,
  GetDocumentStorageResponse,
  DownloadDocusignDocumentRequest,
  DownloadDocusignDocumentResponse,
} from '@hsoa/hsoa-api-documents';
import { DocumentStorageEntity } from './entities/document-storage.entity';
import {
  convertDocumentStorageEntity,
  convertDocumentStorageEntities,
} from './converters/document-storage.converter';
import {
  DocuSignApiError,
  DocumentValidationError,
  DocumentNotFoundError,
} from './errors/document-retrieval.errors';

@Injectable()
export class DocumentStorageService {
  private readonly logger = new Logger(DocumentStorageService.name);
  private readonly apiClient: docusign.ApiClient;
  private readonly docusignConfig: DocuSignConfig;

  constructor(
    @InjectRepository(DocumentStorageEntity)
    private documentStorageRepository: Repository<DocumentStorageEntity>,
    private readonly configService: ConfigService,
    private readonly storageProvider: StorageProvider,
  ) {
    // Initialize DocuSign API client
    this.docusignConfig = this.configService.getDocuSignConfig('documents');
    this.apiClient = new docusign.ApiClient();
    const authServer =
      this.docusignConfig.authServer || 'https://account-d.docusign.com';
    const oauthBasePath = authServer.replace('https://', '');
    this.apiClient.setOAuthBasePath(oauthBasePath);
  }

  async create(
    request: CreateDocumentStorageRequest,
  ): Promise<CreateDocumentStorageResponse> {
    const documentStorage = this.documentStorageRepository.create({
      ...request,
      createdBy: request.createdBy || 'system',
    });

    const saved = await this.documentStorageRepository.save(documentStorage);

    const response = new CreateDocumentStorageResponse();
    response.id = saved.id;
    return response;
  }

  async findAll(): Promise<GetDocumentStoragesResponse> {
    const documentStorages = await this.documentStorageRepository.find();
    const response = new GetDocumentStoragesResponse();
    response.documentStorages =
      convertDocumentStorageEntities(documentStorages);
    return response;
  }

  async findOne(id: string): Promise<GetDocumentStorageResponse> {
    const documentStorage = await this.documentStorageRepository.findOne({
      where: { id },
    });

    if (!documentStorage) {
      throw new NotFoundException(`Document storage with ID ${id} not found`);
    }

    const response = new GetDocumentStorageResponse();
    response.documentStorage = convertDocumentStorageEntity(documentStorage);
    return response;
  }

  async remove(id: string): Promise<void> {
    const documentStorage = await this.documentStorageRepository.findOne({
      where: { id },
    });

    if (!documentStorage) {
      throw new NotFoundException(`Document storage with ID ${id} not found`);
    }

    await this.documentStorageRepository.remove(documentStorage);
  }

  async getDocument(
    request: DownloadDocusignDocumentRequest,
  ): Promise<DownloadDocusignDocumentResponse> {
    this.logger.log(
      `Downloading document from DocuSign - envelopeId: ${request.envelopeId}, documentId: ${request.documentId || 'combined'}`,
    );

    await this.validateRequest(request);

    try {
      const documentBuffer = await this.fetchDocumentFromDocuSign(
        request.envelopeId,
        request.documentId,
      );

      this.logger.log(
        `Successfully retrieved document from DocuSign - size: ${documentBuffer.length} bytes`,
      );

      const fileName = this.generateFileName(
        request.envelopeId,
        request.documentId,
      );
      const contentType = 'application/pdf';

      const response: DownloadDocusignDocumentResponse = {
        content: documentBuffer,
        fileName,
        fileSize: documentBuffer.length,
        contentType,
      };

      this.logger.log(
        `Document download completed successfully - envelopeId: ${request.envelopeId}`,
      );

      return response;
    } catch (error) {
      this.handleDocumentRetrievalError(
        error,
        request.envelopeId,
        request.documentId,
      );
    }
  }

  /**
   * Validates the request using class-validator
   */
  private async validateRequest(
    request: DownloadDocusignDocumentRequest,
  ): Promise<void> {
    const errors = await validate(request);
    if (errors.length > 0) {
      const messages = errors.map((e) =>
        Object.values(e.constraints || {}).join(', '),
      );
      this.logger.error(`Validation failed: ${messages.join('; ')}`);
      throw new DocumentValidationError(messages.join('; '));
    }
  }

  /**
   * Gets DocuSign JWT access token
   */
  private async getAccessToken(): Promise<string> {
    try {
      const integrationKey = this.docusignConfig.integrationKey;
      const userId = this.docusignConfig.userId;
      const scopes = this.docusignConfig.scopes;
      const privateKey = this.getPrivateKey();

      this.logger.debug('Requesting DocuSign JWT access token');

      const results = await this.apiClient.requestJWTUserToken(
        integrationKey,
        userId,
        scopes,
        privateKey,
        3600, // 1 hour expiration
      );

      return results.body.access_token;
    } catch (error) {
      this.logger.error(
        `DocuSign authentication failed: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw new DocuSignApiError(
        `DocuSign authentication failed: ${error instanceof Error ? error.message : String(error)}`,
        error,
      );
    }
  }

  /**
   * Gets DocuSign user info to retrieve account details
   */
  private async getUserInfo(accessToken: string): Promise<any> {
    try {
      this.apiClient.addDefaultHeader('Authorization', `Bearer ${accessToken}`);
      const userInfo = await this.apiClient.getUserInfo(accessToken);
      return userInfo;
    } catch (error) {
      this.logger.error(
        `Failed to get DocuSign user info: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw new DocuSignApiError(
        `Failed to get DocuSign user info: ${error instanceof Error ? error.message : String(error)}`,
        error,
      );
    }
  }

  /**
   * Decodes base64-encoded private key
   */
  private getPrivateKey(): string {
    const base64Key = this.docusignConfig.privateKeyBase64;
    if (!base64Key) {
      throw new DocuSignApiError('DocuSign private key not configured');
    }
    return Buffer.from(base64Key, 'base64').toString('utf-8');
  }

  /**
   * Fetches document from DocuSign using the DocuSign SDK
   */
  private async fetchDocumentFromDocuSign(
    envelopeId: string,
    documentId?: string,
  ): Promise<Buffer> {
    try {
      const docId = documentId || 'combined';

      this.logger.debug(
        `Fetching document from DocuSign - envelopeId: ${envelopeId}, documentId: ${docId}`,
      );

      // Step 1: Get access token
      const accessToken = await this.getAccessToken();

      // Step 2: Get user info to retrieve account details
      const userInfo = await this.getUserInfo(accessToken);
      const accountId = userInfo.accounts[0].accountId;
      const baseUri = userInfo.accounts[0].baseUri;

      this.logger.debug(
        `Using DocuSign account: ${accountId}, baseUri: ${baseUri}`,
      );

      // Step 3: Configure API client
      this.apiClient.setBasePath(`${baseUri}/restapi`);
      this.apiClient.addDefaultHeader('Authorization', `Bearer ${accessToken}`);

      // Step 4: Fetch document
      const envelopesApi = new docusign.EnvelopesApi(this.apiClient);
      const document = await envelopesApi.getDocument(
        accountId,
        envelopeId,
        docId,
      );

      // Step 5: Convert to Buffer
      const buffer = Buffer.from(document as any);

      if (!buffer || buffer.length === 0) {
        throw new DocumentNotFoundError(envelopeId, docId);
      }

      this.logger.debug(
        `Successfully fetched document from DocuSign - size: ${buffer.length} bytes`,
      );

      return buffer;
    } catch (error) {
      // Re-throw known errors
      if (
        error instanceof DocumentNotFoundError ||
        error instanceof DocuSignApiError
      ) {
        throw error;
      }

      // Handle DocuSign API errors
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Failed to fetch document from DocuSign: ${errorMessage}`,
        error instanceof Error ? error.stack : undefined,
      );

      throw new DocuSignApiError(
        `Failed to download document: ${errorMessage}`,
        error,
      );
    }
  }

  /**
   * Generates a standardized file name
   */
  private generateFileName(envelopeId: string, documentId?: string): string {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const docId = documentId || 'combined';
    return `envelope_${envelopeId}_doc_${docId}_${timestamp}.pdf`;
  }

  private async uploadDocumentToS3(
    documentId: string,
    envelopeId: string,
    fileName: string,
    buffer: Buffer,
  ): Promise<string> {
    try {
      const year = new Date().getFullYear();
      const key = `documents/${year}/${documentId}/${envelopeId}/${fileName}`;

      this.logger.debug(
        `Uploading document to S3 - key: ${key}, size: ${buffer.length} bytes`,
      );

      const result = await this.storageProvider.upload(buffer, {
        key,
        contentType: 'application/pdf',
        metadata: {
          envelopeId,
          originalFileName: fileName,
          uploadedAt: new Date().toISOString(),
        },
      });

      const s3Url = `s3://${result.bucket}/${result.key}`;

      this.logger.log(
        `Successfully uploaded document to S3 - url: ${s3Url}, size: ${buffer.length} bytes`,
      );

      return s3Url;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Failed to upload document to S3: ${errorMessage}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw new Error(`S3 upload failed: ${errorMessage}`);
    }
  }

  /**
   * Handles errors during document retrieval with proper logging
   */
  private handleDocumentRetrievalError(
    error: unknown,
    envelopeId: string,
    documentId?: string,
  ): never {
    // Re-throw known errors
    if (
      error instanceof DocuSignApiError ||
      error instanceof DocumentValidationError ||
      error instanceof DocumentNotFoundError
    ) {
      throw error;
    }

    // Log and wrap unexpected errors
    const errorMessage = error instanceof Error ? error.message : String(error);
    this.logger.error(
      `Unexpected error during document retrieval - envelopeId: ${envelopeId}, documentId: ${documentId || 'combined'}, error: ${errorMessage}`,
      error instanceof Error ? error.stack : undefined,
    );

    throw new DocuSignApiError(`Unexpected error: ${errorMessage}`, error);
  }
}
