import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { DocumentSignerOperations } from '../api/document-signers/document-signer.operations';
import { CreateDocumentSignerRequest } from '../api/document-signers/input/create.document-signer.request';
import { UpdateDocumentSignerRequest } from '../api/document-signers/input/update.document-signer.request';
import { CreateDocumentSignerResponse } from '../api/document-signers/output/create.document-signer.response';
import { GetDocumentSignersResponse } from '../api/document-signers/output/get.document-signers.response';
import { GetDocumentSignerResponse } from '../api/document-signers/output/get.document-signer.response';
import { ConfigService } from '@hsoa/hsoa-library-config';

@Injectable()
export class DocumentSignerClient extends DocumentSignerOperations {
  private readonly serviceUrl: string;

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {
    super();
    this.serviceUrl = this.config.getServiceUrl('documents');
  }

  async create(
    request: CreateDocumentSignerRequest,
  ): Promise<CreateDocumentSignerResponse> {
    const response = await firstValueFrom(
      this.http.post<void>(
        `${this.serviceUrl}/api/v1/documents/signers`,
        request,
      ),
    );

    const location = response.headers['location'] as string | undefined;
    if (!location) {
      throw new Error('Missing Location header in response');
    }

    const id = this.extractIdFromLocation(location);
    const result = new CreateDocumentSignerResponse();
    result.id = id;
    return result;
  }

  async findAll(): Promise<GetDocumentSignersResponse> {
    return this.getData<GetDocumentSignersResponse>(
      `${this.serviceUrl}/api/v1/documents/signers`,
    );
  }

  async findOne(id: string): Promise<GetDocumentSignerResponse> {
    return this.getData<GetDocumentSignerResponse>(
      `${this.serviceUrl}/api/v1/documents/signers/${id}`,
    );
  }

  async update(
    id: string,
    request: UpdateDocumentSignerRequest,
  ): Promise<void> {
    await firstValueFrom(
      this.http.patch<void>(
        `${this.serviceUrl}/api/v1/documents/signers/${id}`,
        request,
      ),
    );
  }

  async remove(id: string): Promise<void> {
    await firstValueFrom(
      this.http.delete<void>(
        `${this.serviceUrl}/api/v1/documents/signers/${id}`,
      ),
    );
  }

  private async getData<T>(url: string): Promise<T> {
    const response = await firstValueFrom(this.http.get<T>(url));
    return response.data;
  }

  private extractIdFromLocation(location: string): string {
    const parts = location.split('/');
    const id = parts[parts.length - 1];
    if (!id) {
      throw new Error('Could not parse ID from Location header');
    }
    return id;
  }
}
