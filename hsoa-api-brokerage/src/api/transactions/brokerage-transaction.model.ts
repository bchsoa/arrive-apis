import { Agent } from '../agents/agent.model';
import { Party } from '../parties/party.model';
import { FinancingType } from './financing-type.enum';
import { PropertyType } from './property-type.enum';
import { SourceSystem } from './source-system.enum';
import { TransactionStatus } from './transaction-status.enum';
import { TransactionType } from './transaction-type.enum';
import { BrokerageTransactionAgreement } from './brokerage-transaction-agreement.model';
import { BrokerageTransactionDocument } from '../transaction-documents/brokerage-transaction-document.model';
import { Office } from '../offices/office.model';

export class BrokerageTransaction {
  id: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
  deleted?: boolean | null;

  buyerParties: Party[];
  buyerAgent: Agent;
  sellerAgentId: string;

  brokerageTransactionAgreements: BrokerageTransactionAgreement[];
  brokerageTransactionDocuments: BrokerageTransactionDocument[];

  title: string;
  photo?: string | null;

  streetDirectionPrefix: string;
  streetName: string;
  streetSuffix: string;
  unitNumber: string;
  city: string;
  state: string;
  postalCode: string;

  reviewDate: Date;
  isUnderContract: boolean;
  contractDate: Date;
  closedDate?: Date | null;
  closedReason?: string | null;

  financingType?: FinancingType | null;
  propertyType?: PropertyType;
  sourceSystem: SourceSystem;
  transactionType?: TransactionType | null;
  status: TransactionStatus;
  isActive: boolean;

  envelopeId?: string | null;

  mortgageAddendum?: Record<string, any> | null;
  titleAddendum?: Record<string, any> | null;
  insuranceAddendum?: Record<string, any> | null;
  phmSurvey?: Record<string, any> | null;
  office?: Office | null;
}
