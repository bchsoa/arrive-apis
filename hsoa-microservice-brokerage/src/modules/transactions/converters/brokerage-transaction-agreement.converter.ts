import { BrokerageTransactionAgreement } from '@hsoa/hsoa-api-brokerage';
import { BrokerageTransactionAgreementEntity } from '../entities/transaction-agreement.entity';

export function convertBrokerageTransactionAgreementEntity(
  entity: BrokerageTransactionAgreementEntity,
): BrokerageTransactionAgreement {
  return {
    id: entity.id,
    data: entity.data,
    startDate: entity.startDate,
    endDate: entity.endDate,
    signedAt: entity.signedAt,
    createdAt: entity.createdAt,
    status: entity.transactionAgreementStatus,
  };
}

export function convertBrokerageTransactionAgreementEntities(
  entities: BrokerageTransactionAgreementEntity[],
): BrokerageTransactionAgreement[] {
  return entities.map(convertBrokerageTransactionAgreementEntity);
}
