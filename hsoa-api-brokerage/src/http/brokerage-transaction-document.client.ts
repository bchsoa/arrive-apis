import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { BrokerageTransactionDocumentOperations } from '../api/transaction-documents/brokerage-transaction-document.operations';
import { CreateBrokerageTransactionDocumentRequest } from '../api/transaction-documents/input/create.brokerage-transaction-document.request';
import { UpdateBrokerageTransactionDocumentRequest } from '../api/transaction-documents/input/update.brokerage-transaction-document.request';
import { CreateBrokerageTransactionDocumentResponse } from '../api/transaction-documents/output/create.brokerage-transaction-document.response';
import { GetBrokerageTransactionDocumentResponse } from '../api/transaction-documents/output/get.brokerage-transaction-document.response';
import { GetBrokerageTransactionDocumentsResponse } from '../api/transaction-documents/output/get.brokerage-transaction-documents.response';
import { ConfigService } from '@hsoa/hsoa-library-config';

@Injectable()
export class BrokerageTransactionDocumentClient extends BrokerageTransactionDocumentOperations {
  private readonly serviceUrl: string;

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {
    super();
    this.serviceUrl = this.config.getServiceUrl('brokerage');
  }

  async create(
    request: CreateBrokerageTransactionDocumentRequest,
  ): Promise<CreateBrokerageTransactionDocumentResponse> {
    const response = await firstValueFrom(
      this.http.post<void>(
        `${this.serviceUrl}/api/v1/brokerages/transaction-documents`,
        request,
      ),
    );

    const location = response.headers['location'] as string | undefined;
    if (!location) {
      throw new Error('Missing Location header in response');
    }

    const id = this.extractIdFromLocation(location);
    const result = new CreateBrokerageTransactionDocumentResponse();
    result.id = id;
    return result;
  }

  async findAll(): Promise<GetBrokerageTransactionDocumentsResponse> {
    return this.getData<GetBrokerageTransactionDocumentsResponse>(
      `${this.serviceUrl}/api/v1/brokerages/transaction-documents`,
    );
  }

  async findByTransactionId(
    transactionId: string,
  ): Promise<GetBrokerageTransactionDocumentsResponse> {
    return this.getData<GetBrokerageTransactionDocumentsResponse>(
      `${this.serviceUrl}/api/v1/brokerages/transaction-documents/transaction/${transactionId}`,
    );
  }

  async findOne(id: string): Promise<GetBrokerageTransactionDocumentResponse> {
    return this.getData<GetBrokerageTransactionDocumentResponse>(
      `${this.serviceUrl}/api/v1/brokerages/transaction-documents/${id}`,
    );
  }

  async update(
    id: string,
    request: UpdateBrokerageTransactionDocumentRequest,
  ): Promise<void> {
    await firstValueFrom(
      this.http.patch<void>(
        `${this.serviceUrl}/api/v1/brokerages/transaction-documents/${id}`,
        request,
      ),
    );
  }

  async remove(id: string): Promise<void> {
    await firstValueFrom(
      this.http.delete<void>(
        `${this.serviceUrl}/api/v1/brokerages/transaction-documents/${id}`,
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
