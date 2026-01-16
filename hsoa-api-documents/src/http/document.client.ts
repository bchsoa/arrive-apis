import { Injectable, BadRequestException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { DocumentOperations } from '../api/documents/document.operations';
import { CreateDocumentRequest } from '../api/documents/input/create.document.request';
import { UpdateDocumentRequest } from '../api/documents/input/update.document.request';
import { CreateDocumentResponse } from '../api/documents/output/create.document.response';
import { GetDocumentsResponse } from '../api/documents/output/get.documents.response';
import { GetDocumentResponse } from '../api/documents/output/get.document.response';
import { ConfigService } from '@hsoa/hsoa-library-config';

@Injectable()
export class DocumentClient extends DocumentOperations {
  private readonly serviceUrl: string;

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {
    super();
    this.serviceUrl = this.config.getServiceUrl('documents');
  }

  async create(
    request: CreateDocumentRequest,
  ): Promise<CreateDocumentResponse> {
    const response = await firstValueFrom(
      this.http.post<void>(`${this.serviceUrl}/api/v1/documents`, request),
    );

    const location = response.headers['location'] as string | undefined;
    if (!location) {
      throw new Error('Missing Location header in response');
    }

    const id = this.extractIdFromLocation(location);
    const result = new CreateDocumentResponse();
    result.id = id;
    return result;
  }

  async findAll(): Promise<GetDocumentsResponse> {
    return this.getData<GetDocumentsResponse>(
      `${this.serviceUrl}/api/v1/documents`,
    );
  }

  async findOne(id: string): Promise<GetDocumentResponse> {
    return this.getData<GetDocumentResponse>(
      `${this.serviceUrl}/api/v1/documents/${id}`,
    );
  }

  async findByIds(ids: string[]): Promise<GetDocumentsResponse> {
    const idsParam = ids.join(',');
    return this.getData<GetDocumentsResponse>(
      `${this.serviceUrl}/api/v1/documents?ids=${encodeURIComponent(idsParam)}`,
    );
  }

  async update(id: string, request: UpdateDocumentRequest): Promise<void> {
    await firstValueFrom(
      this.http.patch<void>(
        `${this.serviceUrl}/api/v1/documents/${id}`,
        request,
      ),
    );
  }

  async remove(id: string): Promise<void> {
    await firstValueFrom(
      this.http.delete<void>(`${this.serviceUrl}/api/v1/documents/${id}`),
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
