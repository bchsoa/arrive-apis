import { Injectable } from '@nestjs/common';
import { BrokerageTransaction } from '@hsoa/hsoa-api-brokerage';
import { AgentConverter } from '../../agents/converters/agent.converter';
import { PartyConverter } from '../../parties/converters/party.converter';
import { BrokerageTransactionEntity } from '../entities/transaction.entity';
import { BrokerageTransactionAgreementConverter } from './brokerage-transaction-agreement.converter';
import { BrokerageTransactionDocumentConverter } from '../../transaction-documents/converters/brokerage-transaction-document.converter';
import { DocumentType } from '@hsoa/hsoa-api-documents';
import { OfficeConverter } from '../../offices/converters/office.converter';

@Injectable()
export class BrokerageTransactionConverter {
  constructor(
    private readonly agentConverter: AgentConverter,
    private readonly agreementConverter: BrokerageTransactionAgreementConverter,
    private readonly documentConverter: BrokerageTransactionDocumentConverter,
    private readonly officeConverter: OfficeConverter,
    private readonly partyConverter: PartyConverter,
  ) {}

  async convertToModel(
    entity: BrokerageTransactionEntity,
    documentTypeMap?: Map<string, DocumentType>,
  ): Promise<BrokerageTransaction> {
    const {
      buyerAgent,
      sellerAgent,
      parties,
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
      buyerParties: parties
        ? this.partyConverter.convertManyToModels(parties, {
            includeAgents: false,
          })
        : [],
      buyerAgent: await this.agentConverter.convertToModel(buyerAgent),
      sellerAgentId: sellerAgent?.id ?? null,
      brokerageTransactionAgreements: transactionAgreements
        ? this.agreementConverter.convertManyToModels(transactionAgreements)
        : [],
      brokerageTransactionDocuments: transactionDocuments
        ? this.documentConverter.convertManyToModels(
            transactionDocuments,
            documentTypeMap,
          )
        : [],
      office: office ? this.officeConverter.convertToModel(office) : null,
    };
  }

  async convertManyToModels(
    entities: BrokerageTransactionEntity[],
    documentTypeMap?: Map<string, DocumentType>,
  ): Promise<BrokerageTransaction[]> {
    return Promise.all(
      entities.map((entity) => this.convertToModel(entity, documentTypeMap)),
    );
  }
}
