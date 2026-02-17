import { Injectable } from '@nestjs/common';
import { BrokerageTransactionAgreement } from '@hsoa/hsoa-api-brokerage';
import { BrokerageTransactionAgreementEntity } from '../entities/transaction-agreement.entity';

@Injectable()
export class BrokerageTransactionAgreementConverter {
  convertToModel(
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

  convertManyToModels(
    entities: BrokerageTransactionAgreementEntity[],
  ): BrokerageTransactionAgreement[] {
    return entities.map((e) => this.convertToModel(e));
  }
}
