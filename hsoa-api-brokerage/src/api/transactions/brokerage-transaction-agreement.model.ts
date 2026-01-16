import { TransactionAgreementStatus } from './transaction-agreement-status.enum';

export class BrokerageTransactionAgreement {
  id: string;
  data?: string;
  startDate: Date;
  endDate: Date;
  signedAt?: Date;
  createdAt: Date;
  status: TransactionAgreementStatus;
}
