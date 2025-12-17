import { Injectable, BadRequestException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { DocumentTemplateOperations } from '../api/document-templates/document-template.operations';
import { CreateDocumentTemplateRequest } from '../api/document-templates/input/create.document-template.request';
import { CreateDocumentTemplateResponse } from '../api/document-templates/output/create.document-template.response';
import { GetDocumentTemplatesResponse } from '../api/document-templates/output/get.document-templates.response';
import { GetDocumentTemplateResponse } from '../api/document-templates/output/get.document-template.response';
import { ConfigService } from '@hsoa/hsoa-library-config';

@Injectable()
export class DocumentTemplateClient extends DocumentTemplateOperations {
  private readonly serviceUrl: string;

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {
    super();
    this.serviceUrl = this.config.getServiceUrl('documents');
  }

  async create(
    request: CreateDocumentTemplateRequest,
  ): Promise<CreateDocumentTemplateResponse> {
    const response = await firstValueFrom(
      this.http.post<void>(
        `${this.serviceUrl}/api/v1/document-templates`,
        request,
      ),
    );

    const location = response.headers['location'] as string | undefined;
    if (!location) {
      throw new Error('Missing Location header in response');
    }

    const id = this.extractIdFromLocation(location);
    const result = new CreateDocumentTemplateResponse();
    result.id = id;
    return result;
  }

  async findAll(): Promise<GetDocumentTemplatesResponse> {
    return this.getData<GetDocumentTemplatesResponse>(
      `${this.serviceUrl}/api/v1/document-templates`,
    );
  }

  async findOne(id: string): Promise<GetDocumentTemplateResponse> {
    return this.getData<GetDocumentTemplateResponse>(
      `${this.serviceUrl}/api/v1/document-templates/${id}`,
    );
  }

  async findByDocumentTypeCode(
    documentTypeCode: string,
  ): Promise<GetDocumentTemplateResponse> {
    return this.getData<GetDocumentTemplateResponse>(
      `${this.serviceUrl}/api/v1/document-templates/by-type/${documentTypeCode}`,
    );
  }

  async remove(id: string): Promise<void> {
    await firstValueFrom(
      this.http.delete<void>(
        `${this.serviceUrl}/api/v1/document-templates/${id}`,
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
