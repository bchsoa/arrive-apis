import { Injectable, BadRequestException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { DocumentTypeOperations } from '../api/document-types/document-type.operations';
import { CreateDocumentTypeRequest } from '../api/document-types/input/create.document-type.request';
import { UpdateDocumentTypeRequest } from '../api/document-types/input/update.document-type.request';
import { CreateDocumentTypeResponse } from '../api/document-types/output/create.document-type.response';
import { GetDocumentTypesResponse } from '../api/document-types/output/get.document-types.response';
import { GetDocumentTypeResponse } from '../api/document-types/output/get.document-type.response';
import { ConfigService } from '@hsoa/hsoa-library-config';

@Injectable()
export class DocumentTypeClient extends DocumentTypeOperations {
  private readonly serviceUrl: string;

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {
    super();
    this.serviceUrl = this.config.getServiceUrl('documents');
  }

  async create(
    request: CreateDocumentTypeRequest,
  ): Promise<CreateDocumentTypeResponse> {
    const response = await firstValueFrom(
      this.http.post<void>(`${this.serviceUrl}/api/v1/document-types`, request),
    );

    const location = response.headers['location'] as string | undefined;
    if (!location) {
      throw new Error('Missing Location header in response');
    }

    const id = this.extractIdFromLocation(location);
    const result = new CreateDocumentTypeResponse();
    result.id = id;
    return result;
  }

  async findAll(): Promise<GetDocumentTypesResponse> {
    return this.getData<GetDocumentTypesResponse>(
      `${this.serviceUrl}/api/v1/document-types`,
    );
  }

  async findOne(id: string): Promise<GetDocumentTypeResponse> {
    return this.getData<GetDocumentTypeResponse>(
      `${this.serviceUrl}/api/v1/document-types/${id}`,
    );
  }

  async findByDocumentTypeCode(
    documentTypeCode: string,
  ): Promise<GetDocumentTypeResponse> {
    return this.getData<GetDocumentTypeResponse>(
      `${this.serviceUrl}/api/v1/document-types/by-code/${documentTypeCode}`,
    );
  }

  async update(id: string, request: UpdateDocumentTypeRequest): Promise<void> {
    await firstValueFrom(
      this.http.patch<void>(
        `${this.serviceUrl}/api/v1/document-types/${id}`,
        request,
      ),
    );
  }

  async remove(id: string): Promise<void> {
    await firstValueFrom(
      this.http.delete<void>(`${this.serviceUrl}/api/v1/document-types/${id}`),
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
