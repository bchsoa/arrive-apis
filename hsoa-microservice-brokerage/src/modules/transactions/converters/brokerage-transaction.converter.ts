import { BrokerageTransaction } from '@hsoa/hsoa-api-brokerage';
import { BrokerageTransactionEntity } from '../entities/transaction.entity';
import { convertBrokerageTransactionAgreementEntities } from './brokerage-transaction-agreement.converter';
import { convertBrokerageTransactionDocuments } from '../../transaction-documents/converters/brokerage-transaction-document.converter';
import { DocumentType } from '@hsoa/hsoa-api-documents';
import { convertOfficeEntityToModel } from '../../offices/converters/office.converter';

export function convertBrokerageTransactionEntity(
  entity: BrokerageTransactionEntity,
  documentTypeMap?: Map<string, DocumentType>,
): BrokerageTransaction {
  const {
    buyerAgent,
    sellerAgent,
    // parties,
    transactionAgreements,
    transactionDocuments,
    office,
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
    status: rest.status!,
    isUnderContract: rest.isUnderContract ?? false,
    isActive: rest.isActive ?? true,
    envelopeId: rest.envelopeId ?? null,
    buyerAgentId: buyerAgent?.id ?? null,
    sellerAgentId: sellerAgent?.id ?? null,
    brokerageTransactionAgreements: transactionAgreements
      ? convertBrokerageTransactionAgreementEntities(transactionAgreements)
      : [],
    brokerageTransactionDocuments: transactionDocuments
      ? convertBrokerageTransactionDocuments(
          transactionDocuments,
          documentTypeMap,
        )
      : [],
    office: office ? convertOfficeEntityToModel(office) : null,
  };
}

export function convertBrokerageTransactionEntities(
  entities: BrokerageTransactionEntity[],
  documentTypeMap?: Map<string, DocumentType>,
): BrokerageTransaction[] {
  return entities.map((entity) =>
    convertBrokerageTransactionEntity(entity, documentTypeMap),
  );
}
