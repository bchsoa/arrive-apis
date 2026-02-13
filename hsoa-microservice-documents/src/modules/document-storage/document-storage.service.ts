import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService, DocuSignConfig } from '@hsoa/hsoa-library-config';
import { StorageProvider, SignedUrlType } from '@hsoa/hsoa-library-storage';
import { ApiClient, EnvelopesApi } from 'docusign-esign';
import {
  CreateDocumentStorageRequest,
  CreateDocumentStorageResponse,
  GetDocumentStoragesResponse,
  GetDocumentStorageResponse,
  DownloadDocusignDocumentRequest,
  DownloadDocusignDocumentResponse,
  UploadDocumentToS3Response,
} from '@hsoa/hsoa-api-documents';
import { DocumentStorageEntity } from './entities/document-storage.entity';
import { DocumentStorageConverter } from './converters/document-storage.converter';
import {
  DocuSignApiError,
  DocumentValidationError,
  DocumentNotFoundError,
} from './errors/document-retrieval.errors';
import { BaseRepository } from '@hsoa/hsoa-library-commons';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import jwt from 'jsonwebtoken';

export type CustomSignedUrlPayload = {
  documentId: string;
};

@Injectable()
export class DocumentStorageService {
  private readonly apiClient: ApiClient;
  private readonly docusignConfig: DocuSignConfig;
  private readonly storageRepo: BaseRepository<DocumentStorageEntity>;

  constructor(
    private readonly logger: LoggerService,
    @InjectRepository(DocumentStorageEntity)
    documentStorageRepository: Repository<DocumentStorageEntity>,
    private readonly configService: ConfigService,
    private readonly storageProvider: StorageProvider,
    private readonly documentStorageConverter: DocumentStorageConverter,
  ) {
    this.storageRepo = new BaseRepository(documentStorageRepository);
    // Initialize DocuSign API client
    this.docusignConfig = this.configService.getDocuSignConfig('documents');
    this.apiClient = new ApiClient();
    const authServer =
      this.docusignConfig.authServer || 'https://account-d.docusign.com';
    const oauthBasePath = authServer.replace('https://', '');
    this.apiClient.setOAuthBasePath(oauthBasePath);
  }

  async create(
    request: CreateDocumentStorageRequest,
  ): Promise<CreateDocumentStorageResponse> {
    const documentStorage = this.storageRepo.create({
      ...request,
      createdBy: request.createdBy || 'system',
    });

    const saved = await this.storageRepo.save(documentStorage);

    return { id: saved.id };
  }

  async findAll(): Promise<GetDocumentStoragesResponse> {
    const documentStorages = await this.storageRepo.find();
    return {
      documentStorages:
        this.documentStorageConverter.convertManyToModels(documentStorages),
    };
  }

  async findOne(id: string): Promise<GetDocumentStorageResponse> {
    const documentStorage = await this.storageRepo.findOne({
      where: { id },
    });

    if (!documentStorage) {
      this.logger.error(
        `Document storage with ID ${id} not found`,
        undefined,
        DocumentStorageService.name,
      );
      throw new NotFoundException(`Document storage with ID ${id} not found`);
    }

    return {
      documentStorage:
        this.documentStorageConverter.convertToModel(documentStorage),
    };
  }

  async remove(id: string): Promise<void> {
    // Soft delete: set deleted=true and deletedAt timestamp
    // update() will silently succeed if storage doesn't exist (affected: 0)
    await this.storageRepo.update(id, {
      deleted: true,
      deletedAt: new Date(),
    });
  }

  async getDocument(
    request: DownloadDocusignDocumentRequest,
  ): Promise<DownloadDocusignDocumentResponse> {
    this.logger.info(
      `Downloading document from DocuSign - envelopeId: ${request.envelopeId}, documentId: ${request.documentId || 'combined'}`,
      DocumentStorageService.name,
    );

    try {
      const documentBuffer = await this.fetchDocumentFromDocuSign(
        request.envelopeId,
      );

      this.logger.info(
        `Successfully retrieved document from DocuSign - size: ${documentBuffer.length} bytes`,
        DocumentStorageService.name,
      );

      const fileName = this.generateFileName(
        request.envelopeId,
        request.documentId,
      );
      const contentType = 'application/pdf';

      return {
        content: documentBuffer,
        fileName,
        fileSize: documentBuffer.length,
        contentType,
      };
    } catch (error) {
      this.handleDocumentRetrievalError(
        error,
        request.envelopeId,
        request.documentId,
      );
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

      this.logger.debug(
        'Requesting DocuSign JWT access token',
        DocumentStorageService.name,
      );

      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const results = await this.apiClient.requestJWTUserToken(
        integrationKey,
        userId,
        scopes,
        privateKey,
        3600, // 1 hour expiration
      );

      // eslint-disable-next-line @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-member-access
      return results.body.access_token;
    } catch (error) {
      this.logger.error(
        `DocuSign authentication failed: ${error instanceof Error ? error.message : String(error)}`,
        undefined,
        DocumentStorageService.name,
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
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const userInfo = await this.apiClient.getUserInfo(accessToken);
      return userInfo;
    } catch (error) {
      this.logger.error(
        `Failed to get DocuSign user info: ${error instanceof Error ? error.message : String(error)}`,
        undefined,
        DocumentStorageService.name,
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
  private getPrivateKey(): Buffer<ArrayBuffer> {
    const base64Key = this.docusignConfig.privateKeyBase64;
    if (!base64Key) {
      this.logger.error(
        'DocuSign private key not configured',
        undefined,
        DocumentStorageService.name,
      );
      throw new DocuSignApiError('DocuSign private key not configured');
    }
    return Buffer.from(base64Key, 'base64');
  }

  /**
   * Fetches document from DocuSign using the DocuSign SDK
   */
  private async fetchDocumentFromDocuSign(envelopeId: string): Promise<Buffer> {
    try {
      this.logger.debug(
        `Fetching document from DocuSign - envelopeId: ${envelopeId}, documentId: combined`,
        DocumentStorageService.name,
      );

      // Step 1: Get access token
      const accessToken = await this.getAccessToken();

      // Step 2: Get user info to retrieve account details
      /* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access */
      const userInfo = await this.getUserInfo(accessToken);
      const accountId = userInfo.accounts[0].accountId;
      const baseUri = userInfo.accounts[0].baseUri;
      /* eslint-enable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access */

      this.logger.debug(
        `Using DocuSign account: ${accountId}, baseUri: ${baseUri}`,
        DocumentStorageService.name,
      );

      // Step 3: Configure API client
      this.apiClient.setBasePath(`${baseUri}/restapi`);
      this.apiClient.addDefaultHeader('Authorization', `Bearer ${accessToken}`);

      // Step 4: Fetch document
      const envelopesApi = new EnvelopesApi(this.apiClient);
      const document = await envelopesApi.getDocument(
        accountId,
        envelopeId,
        'combined',
        {},
        undefined,
      );

      // Step 5: Convert to Buffer
      const buffer = Buffer.from(document as any);

      if (!buffer || buffer.length === 0) {
        this.logger.error(
          `Document not found in DocuSign - envelopeId: ${envelopeId}, documentId: combined`,
          undefined,
          DocumentStorageService.name,
        );
        throw new DocumentNotFoundError(envelopeId, 'combined');
      }

      this.logger.debug(
        `Successfully fetched document from DocuSign - size: ${buffer.length} bytes`,
        DocumentStorageService.name,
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
        DocumentStorageService.name,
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

  async uploadDocumentToS3(
    documentId: string,
    envelopeId: string,
    fileName: string,
    buffer: Buffer,
  ): Promise<UploadDocumentToS3Response> {
    try {
      const year = new Date().getFullYear();
      const key = `documents/${year}/${documentId}/${envelopeId}/${fileName}`;
      const uploadedAt = new Date().toISOString();

      this.logger.debug(
        `Uploading document to S3 - key: ${key}, size: ${buffer.length} bytes`,
        DocumentStorageService.name,
      );

      const result = await this.storageProvider.upload(buffer, {
        key,
        contentType: 'application/pdf',
        metadata: {
          envelopeId,
          originalFileName: fileName,
          uploadedAt,
        },
      });

      const s3Uri = `s3://${result.bucket}/${result.key}`;

      // Generate a signed URL for accessing the document (valid for 7 days)
      const signedUrl = await this.storageProvider.getSignedUrl({
        key: result.key,
        bucket: result.bucket,
        expiresIn: 604800, // 7 days in seconds
        operation: SignedUrlType.GET,
      });

      this.logger.info(
        `Successfully uploaded document to S3 - s3Uri: ${s3Uri}, size: ${buffer.length} bytes`,
        DocumentStorageService.name,
      );

      const response: UploadDocumentToS3Response = {
        key: result.key,
        bucket: result.bucket,
        s3Uri,
        url: signedUrl,
        size: buffer.length,
        contentType: 'application/pdf',
        uploadedAt,
        etag: result.etag,
      };

      return response;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Failed to upload document to S3: ${errorMessage}`,
        error instanceof Error ? error.stack : undefined,
        DocumentStorageService.name,
      );
      throw new Error(`S3 upload failed: ${errorMessage}`);
    }
  }

  async getCustomSignedUrlForDocument(
    documentId: string,
    expiresIn: number,
  ): Promise<string> {
    try {
      const payload: CustomSignedUrlPayload = {
        documentId,
      };

      const signedTokenPromise = new Promise<string>((res, rej) => {
        jwt.sign(
          payload,
          this.configService.getStorageConfig('documents').signingSecret,
          {
            expiresIn,
          },
          (err, result) => {
            if (err) rej(err);
            else res(result as string);
          },
        );
      });
      const signedToken = await signedTokenPromise;

      return `${this.configService.getServiceUrl('arrive')}/documents/${signedToken}`;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Failed to generate custom signed URL ${errorMessage}`,
        error instanceof Error ? error.stack : undefined,
        DocumentStorageService.name,
      );

      if (error instanceof HttpException) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to generate custom signed url: ${errorMessage}`,
      );
    }
  }

  async getProviderSignedUrlForDocumentToken(token: string): Promise<string> {
    try {
      this.logger.debug(
        `Generating provider signed URL for document from token`,
        DocumentStorageService.name,
      );

      const verifyPromise = new Promise<CustomSignedUrlPayload>((res, rej) => {
        jwt.verify(
          token,
          this.configService.getStorageConfig('documents').signingSecret,
          (err, result) => {
            if (err) rej(err);
            else res(result as CustomSignedUrlPayload);
          },
        );
      });
      const decoded = await verifyPromise;

      const storageProviderSignedUrl =
        await this.getProviderSignedUrlForDocument(
          decoded.documentId,
          60 * 60 * 24 * 2, // 48 hours
        );

      return storageProviderSignedUrl;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Failed to generate provider signed URL from document token ${errorMessage}`,
        error instanceof Error ? error.stack : undefined,
        DocumentStorageService.name,
      );

      if (error instanceof HttpException) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Provider signed URL generation from token failed: ${errorMessage}`,
      );
    }
  }

  async getProviderSignedUrlForDocument(
    documentId: string,
    expiresInSeconds: number,
  ): Promise<string> {
    try {
      this.logger.debug(
        `Generating provider signed URL for document ${documentId}, expiresIn: ${expiresInSeconds} seconds`,
        DocumentStorageService.name,
      );

      const documentStorageItem = await this.storageRepo.findOne({
        where: {
          document: {
            id: documentId,
          },
        },
      });

      if (!documentStorageItem) {
        throw new NotFoundException(`Document with ID ${documentId} not found`);
      }

      const uri = documentStorageItem.fileUri;
      // uri format: <provider>://<bucket>/<key>
      const uriPattern = /^([^:]+):\/\/([^/]+)\/(.+)$/;
      const match = uri.match(uriPattern);

      if (!match) {
        throw new BadRequestException(`Invalid URI format: ${uri}`);
      }

      const [, , bucket, key] = match;

      if (!bucket || !key) {
        throw new BadRequestException(`Invalid URI format: ${uri}`);
      }

      const signedUrl = await this.storageProvider.getSignedUrl({
        key,
        bucket,
        expiresIn: expiresInSeconds,
      });

      return signedUrl;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Failed to generate provider signed URL ${errorMessage}`,
        error instanceof Error ? error.stack : undefined,
        DocumentStorageService.name,
      );

      if (error instanceof HttpException) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Provider signed URL generation failed: ${errorMessage}`,
      );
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
      DocumentStorageService.name,
    );

    throw new DocuSignApiError(`Unexpected error: ${errorMessage}`, error);
  }
}
