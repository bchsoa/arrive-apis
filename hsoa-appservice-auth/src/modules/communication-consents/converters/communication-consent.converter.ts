import { CommunicationConsentEntity } from '../entities/communication-consent.entity';
import { CommunicationConsent } from '@hsoa/hsoa-api-auth';

export function convertToCommunicationConsent(
  entity: CommunicationConsentEntity,
): CommunicationConsent {
  const consent = new CommunicationConsent();
  consent.id = entity.id;
  consent.userId = entity.userId;
  consent.phone = entity.phone;
  consent.tcpaConsentGiven = entity.tcpaConsentGiven;
  consent.createdAt = entity.createdAt;
  consent.updatedAt = entity.updatedAt;
  return consent;
}
