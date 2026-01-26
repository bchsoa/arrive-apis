import { CreateCommunicationConsentRequest } from './input/create-communication-consent.request';
import { UpdateCommunicationConsentRequest } from './input/update-communication-consent.request';
import { CreateCommunicationConsentResponse } from './output/create-communication-consent.response';
import { GetCommunicationConsentResponse } from './output/get-communication-consent.response';

export interface CommunicationConsentsOperations {
  create(
    request: CreateCommunicationConsentRequest,
  ): Promise<CreateCommunicationConsentResponse>;

  findByUserId(userId: string): Promise<GetCommunicationConsentResponse>;

  update(
    userId: string,
    request: UpdateCommunicationConsentRequest,
  ): Promise<void>;

  upsertByUserId(
    userId: string,
    request: UpdateCommunicationConsentRequest,
  ): Promise<CreateCommunicationConsentResponse>;
}
