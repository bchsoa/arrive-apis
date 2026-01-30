import {
  DocumentStorageClient,
  GenerateProviderSignedUrlForTokenDocumentStorageResponse,
} from '@hsoa/hsoa-api-documents';
import { withMicroserviceErrorHandling } from '@hsoa/hsoa-library-commons';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import { Injectable } from '@nestjs/common';
@Injectable()
export class DocumentService {
  constructor(
    private readonly logger: LoggerService,
    private readonly documentStorageClient: DocumentStorageClient,
  ) {}

  async getProviderSignedUrlForToken(token: string) {
    const providerUrlRes =
      await withMicroserviceErrorHandling<GenerateProviderSignedUrlForTokenDocumentStorageResponse>(
        () =>
          this.documentStorageClient.generateProviderSignedUrlForToken({
            token,
          }),
        `Failed to generate signed url for token ${token}`,
        this.logger,
        DocumentService.name,
      );
    return providerUrlRes;
  }
}
