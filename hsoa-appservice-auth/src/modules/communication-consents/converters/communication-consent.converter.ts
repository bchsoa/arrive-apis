import { CommunicationConsentEntity } from '../entities/communication-consent.entity';
import { CommunicationConsent } from '@hsoa/hsoa-api-auth';

export function convertToCommunicationConsent(
  entity: CommunicationConsentEntity,
): CommunicationConsent {
  return {
    id: entity.id,
    userId: entity.userId,
    phone: entity.phone,
    tcpaConsentGiven: entity.tcpaConsentGiven,
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
  };
}
