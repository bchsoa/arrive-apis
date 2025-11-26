import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { AuditLogOperations } from '../api/audit-logs/audit-log.operations';
import { CreateAuditLogRequest } from '../api/audit-logs/input/create.audit-log.request';
import { CreateAuditLogResponse } from '../api/audit-logs/output/create.audit-log.response';
import { GetAuditLogsResponse } from '../api/audit-logs/output/get.audit-logs.response';
import { GetAuditLogResponse } from '../api/audit-logs/output/get.audit-log.response';
import { ConfigService } from '@hsoa/hsoa-library-config';

@Injectable()
export class AuditLogClient extends AuditLogOperations {
  private readonly serviceUrl: string;

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {
    super();
    this.serviceUrl = this.config.getServiceUrl('documents');
  }

  async create(
    request: CreateAuditLogRequest,
  ): Promise<CreateAuditLogResponse> {
    const response = await firstValueFrom(
      this.http.post<void>(
        `${this.serviceUrl}/api/v1/documents/audit-logs`,
        request,
      ),
    );

    const location = response.headers['location'] as string | undefined;
    if (!location) {
      throw new Error('Missing Location header in response');
    }

    const id = this.extractIdFromLocation(location);
    const result = new CreateAuditLogResponse();
    result.id = id;
    return result;
  }

  async findAll(): Promise<GetAuditLogsResponse> {
    return this.getData<GetAuditLogsResponse>(
      `${this.serviceUrl}/api/v1/documents/audit-logs`,
    );
  }

  async findOne(id: string): Promise<GetAuditLogResponse> {
    return this.getData<GetAuditLogResponse>(
      `${this.serviceUrl}/api/v1/documents/audit-logs/${id}`,
    );
  }

  async remove(id: string): Promise<void> {
    await firstValueFrom(
      this.http.delete<void>(
        `${this.serviceUrl}/api/v1/documents/audit-logs/${id}`,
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
