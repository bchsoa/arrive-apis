import { BrokerageTransaction } from '@hsoa/hsoa-api-brokerage';
import { BrokerageTransactionEntity } from '../entities/transaction.entity';
import { convertBrokerageTransactionAgreementEntities } from './brokerage-transaction-agreement.converter';
import { convertBrokerageTransactionDocuments } from './brokerage-transaction-document.converter';

export function convertBrokerageTransactionEntity(
  entity: BrokerageTransactionEntity,
): BrokerageTransaction {
  const {
    buyerAgent,
    sellerAgent,
    // parties,
    transactionAgreements,
    transactionDocuments,
    ...rest
  } = entity;

  return {
    ...rest,
    photo: rest.photo ?? null,
    deletedAt: rest.deletedAt ?? null,
    closedDate: rest.closedDate ?? null,
    closedReason: rest.closedReason ?? null,
    financingType: rest.financingType ?? null,
    transactionType: rest.transactionType ?? null,
    status: rest.status ?? null,
    isUnderContract: rest.isUnderContract ?? false,
    isActive: rest.isActive ?? true,
    envelopeId: rest.envelopeId ?? null,
    buyerAgentId: buyerAgent?.id ?? null,
    sellerAgentId: sellerAgent?.id ?? null,
    brokerageTransactionAgreements: transactionAgreements
      ? convertBrokerageTransactionAgreementEntities(transactionAgreements)
      : [],
    brokerageTransactionDocuments: transactionDocuments
      ? convertBrokerageTransactionDocuments(transactionDocuments)
      : [],
  };
}

export function convertBrokerageTransactionEntities(
  entities: BrokerageTransactionEntity[],
): BrokerageTransaction[] {
  return entities.map(convertBrokerageTransactionEntity);
}
