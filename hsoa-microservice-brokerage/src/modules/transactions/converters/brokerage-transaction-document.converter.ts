import { BrokerageTransactionDocument } from '@hsoa/hsoa-api-brokerage';
import { BrokerageTransactionDocumentEntity } from '../entities/transaction-document.entity';

export function convertBrokerageTransactionDocument(
  entity: BrokerageTransactionDocumentEntity,
): BrokerageTransactionDocument {
  return {
    id: entity.id,
    documentName: entity.documentName,
  };
}

export function convertBrokerageTransactionDocuments(
  entities: BrokerageTransactionDocumentEntity[],
): BrokerageTransactionDocument[] {
  return entities.map(convertBrokerageTransactionDocument);
}
