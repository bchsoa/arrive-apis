import { Injectable, BadRequestException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { DocumentStorageOperations } from '../api/document-storage/document-storage.operations';
import { CreateDocumentStorageRequest } from '../api/document-storage/input/create.document-storage.request';
import { CreateDocumentStorageResponse } from '../api/document-storage/output/create.document-storage.response';
import { GetDocumentStoragesResponse } from '../api/document-storage/output/get.document-storages.response';
import { GetDocumentStorageResponse } from '../api/document-storage/output/get.document-storage.response';
import { ConfigService } from '@hsoa/hsoa-library-config';

@Injectable()
export class DocumentStorageClient extends DocumentStorageOperations {
  private readonly serviceUrl: string;

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {
    super();
    this.serviceUrl = this.config.getServiceUrl('documents');
  }

  async create(
    request: CreateDocumentStorageRequest,
  ): Promise<CreateDocumentStorageResponse> {
    const response = await firstValueFrom(
      this.http.post<void>(
        `${this.serviceUrl}/api/v1/document-storage`,
        request,
      ),
    );

    const location = response.headers['location'] as string | undefined;
    if (!location) {
      throw new Error('Missing Location header in response');
    }

    const id = this.extractIdFromLocation(location);
    const result = new CreateDocumentStorageResponse();
    result.id = id;
    return result;
  }

  async findAll(): Promise<GetDocumentStoragesResponse> {
    return this.getData<GetDocumentStoragesResponse>(
      `${this.serviceUrl}/api/v1/document-storage`,
    );
  }

  async findOne(id: string): Promise<GetDocumentStorageResponse> {
    return this.getData<GetDocumentStorageResponse>(
      `${this.serviceUrl}/api/v1/document-storage/${id}`,
    );
  }

  async remove(id: string): Promise<void> {
    await firstValueFrom(
      this.http.delete<void>(
        `${this.serviceUrl}/api/v1/document-storage/${id}`,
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
      throw new BadRequestException({
        statusCode: 400,
        message: 'Could not parse ID from Location header',
      });
    }
    return id;
  }
}
