import { GetAgreementResponse } from '../models/output/get.agreement.response';
import { BrokerageTransaction } from '@hsoa/hsoa-api-brokerage';
import { User } from '@hsoa/hsoa-api-auth';
import { convertUserToBuyer } from './user-to-buyer.converter';
import { convertUserToAgent } from './user-to-agent.converter';

export function convertToAgreementResponse(
  transaction: BrokerageTransaction,
  buyerUser: User,
  buyerId: string,
  agentUser: User,
  agentId: string,
): GetAgreementResponse {
  const response = new GetAgreementResponse();
  response.transactionId = transaction.id;
  response.buyer = convertUserToBuyer(buyerUser, buyerId);
  response.agent = convertUserToAgent(agentUser, agentId);
  response.agreements = transaction.brokerageTransactionAgreements;
  response.documents = transaction.brokerageTransactionDocuments;
  return response;
}
