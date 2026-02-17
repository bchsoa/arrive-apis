import { Injectable } from '@nestjs/common';
import { BrokerageTransactionDocument } from '@hsoa/hsoa-api-brokerage';
import { BrokerageTransactionDocumentEntity } from '../entities/transaction-document.entity';
import { DocumentType } from '@hsoa/hsoa-api-documents';

@Injectable()
export class BrokerageTransactionDocumentConverter {
  convertToModel(
    entity: BrokerageTransactionDocumentEntity,
    documentTypeMap?: Map<string, DocumentType>,
  ): BrokerageTransactionDocument {
    const documentType = documentTypeMap?.get(entity.documentTypeId);

    return {
      id: entity.id,
      documentId: entity.documentId,
      documentName: entity.documentName,
      documentTypeDescription: documentType?.documentTypeDescription,
      documentTypeName: documentType?.documentTypeName,
      documentTypeCode: documentType?.documentTypeCode,
    };
  }

  convertManyToModels(
    entities: BrokerageTransactionDocumentEntity[],
    documentTypeMap?: Map<string, DocumentType>,
  ): BrokerageTransactionDocument[] {
    return entities.map((e) => this.convertToModel(e, documentTypeMap));
  }
}
