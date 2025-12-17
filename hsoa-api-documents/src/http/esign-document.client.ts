import { Injectable, BadRequestException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { EsignDocumentOperations } from '../api/esign-documents/esign-document.operations';
import { CreateEsignDocumentRequest } from '../api/esign-documents/input/create.esign-document.request';
import { UpdateEsignDocumentRequest } from '../api/esign-documents/input/update.esign-document.request';
import { CreateEsignDocumentResponse } from '../api/esign-documents/output/create.esign-document.response';
import { GetEsignDocumentsResponse } from '../api/esign-documents/output/get.esign-documents.response';
import { GetEsignDocumentResponse } from '../api/esign-documents/output/get.esign-document.response';
import { ConfigService } from '@hsoa/hsoa-library-config';

@Injectable()
export class EsignDocumentClient extends EsignDocumentOperations {
  private readonly serviceUrl: string;

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {
    super();
    this.serviceUrl = this.config.getServiceUrl('documents');
  }

  async create(
    request: CreateEsignDocumentRequest,
  ): Promise<CreateEsignDocumentResponse> {
    const response = await firstValueFrom(
      this.http.post<void>(
        `${this.serviceUrl}/api/v1/esign-documents`,
        request,
      ),
    );

    const location = response.headers['location'] as string | undefined;
    if (!location) {
      throw new Error('Missing Location header in response');
    }

    const id = this.extractIdFromLocation(location);
    const result = new CreateEsignDocumentResponse();
    result.id = id;
    return result;
  }

  async findAll(): Promise<GetEsignDocumentsResponse> {
    return this.getData<GetEsignDocumentsResponse>(
      `${this.serviceUrl}/api/v1/esign-documents`,
    );
  }

  async findOne(id: string): Promise<GetEsignDocumentResponse> {
    return this.getData<GetEsignDocumentResponse>(
      `${this.serviceUrl}/api/v1/esign-documents/${id}`,
    );
  }

  async update(id: string, request: UpdateEsignDocumentRequest): Promise<void> {
    await firstValueFrom(
      this.http.patch<void>(
        `${this.serviceUrl}/api/v1/esign-documents/${id}`,
        request,
      ),
    );
  }

  async remove(id: string): Promise<void> {
    await firstValueFrom(
      this.http.delete<void>(`${this.serviceUrl}/api/v1/esign-documents/${id}`),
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
      throw new BadRequestException({
        statusCode: 400,
        message: 'Could not parse ID from Location header',
      });
    }
    return id;
  }
}
