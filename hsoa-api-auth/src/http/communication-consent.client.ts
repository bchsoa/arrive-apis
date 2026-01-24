import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@hsoa/hsoa-library-config';
import { firstValueFrom } from 'rxjs';
import { CreateCommunicationConsentRequest } from '../api/communication-consents/input/create-communication-consent.request';
import { UpdateCommunicationConsentRequest } from '../api/communication-consents/input/update-communication-consent.request';
import { CreateCommunicationConsentResponse } from '../api/communication-consents/output/create-communication-consent.response';
import { GetCommunicationConsentResponse } from '../api/communication-consents/output/get-communication-consent.response';
import { CommunicationConsentsOperations } from '../api/communication-consents/communication-consents.operations';

@Injectable()
export class CommunicationConsentClient
  implements CommunicationConsentsOperations
{
  private readonly serviceUrl: string;

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {
    this.serviceUrl = this.config.getServiceUrl('auth');
  }

  async create(
    request: CreateCommunicationConsentRequest,
  ): Promise<CreateCommunicationConsentResponse> {
    const response = await firstValueFrom(
      this.http.post<CreateCommunicationConsentResponse>(
        `${this.serviceUrl}/api/v1/auth/communication-consents`,
        request,
      ),
    );
    return response.data;
  }

  async findByUserId(userId: string): Promise<GetCommunicationConsentResponse> {
    const response = await firstValueFrom(
      this.http.get<GetCommunicationConsentResponse>(
        `${this.serviceUrl}/api/v1/auth/communication-consents/users/${userId}`,
      ),
    );
    return response.data;
  }

  async update(
    userId: string,
    request: UpdateCommunicationConsentRequest,
  ): Promise<void> {
    await firstValueFrom(
      this.http.patch<void>(
        `${this.serviceUrl}/api/v1/auth/communication-consents/users/${userId}`,
        request,
      ),
    );
  }

  async upsertByUserId(
    userId: string,
    request: UpdateCommunicationConsentRequest,
  ): Promise<CreateCommunicationConsentResponse> {
    const response = await firstValueFrom(
      this.http.put<CreateCommunicationConsentResponse>(
        `${this.serviceUrl}/api/v1/auth/communication-consents/users/${userId}`,
        request,
      ),
    );
    return response.data;
  }
}
