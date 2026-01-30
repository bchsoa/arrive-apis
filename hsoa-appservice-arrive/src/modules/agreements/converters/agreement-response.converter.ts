import { GetAgreementResponse } from '../models/output/get.agreement.response';
import { BrokerageTransaction } from '@hsoa/hsoa-api-brokerage';
import { User } from '@hsoa/hsoa-api-auth';
import { convertUserToBuyer } from './user-to-buyer.converter';
import { convertUserToAgent } from './user-to-agent.converter';
import { MortgageAddendum } from '../models/mortgage-addendum.model';
import { Document } from '@hsoa/hsoa-api-documents';

/**
 * Extracts agentToBuyerNotes from the first agreement's data JSON field.
 */
function extractAgentNotes(
  agreements: BrokerageTransaction['brokerageTransactionAgreements'],
): string | undefined {
  if (!agreements || agreements.length === 0) return undefined;

  const firstAgreement = agreements[0];
  if (!firstAgreement.data) return undefined;

  try {
    const dataJson = JSON.parse(firstAgreement.data);
    return dataJson.agentToBuyerNotes ?? undefined;
  } catch {
    return undefined;
  }
}

export function convertToAgreementResponse(
  transaction: BrokerageTransaction,
  buyerUser: User,
  buyerId: string,
  agentUser: User,
  agentId: string,
  documents: Document[],
  coBuyerUsers: {
    user: User;
    userId: string;
    signedAt?: Date;
    tcpaConsentGiven?: boolean;
  }[] = [],
  buyerSignedAt?: Date,
  buyerTcpaConsentGiven: boolean = false,
): GetAgreementResponse {
  const response = new GetAgreementResponse();
  response.transactionId = transaction.id;
  response.buyer = convertUserToBuyer(
    buyerUser,
    buyerId,
    buyerSignedAt,
    buyerTcpaConsentGiven,
  );

  // Convert co-buyers and attach to primary buyer
  response.buyer.coBuyers = coBuyerUsers.map((coBuyer) =>
    convertUserToBuyer(
      coBuyer.user,
      coBuyer.userId,
      coBuyer.signedAt,
      coBuyer.tcpaConsentGiven ?? false,
    ),
  );

  // Extract agent notes from agreement data
  const agentNotes = extractAgentNotes(
    transaction.brokerageTransactionAgreements,
  );

  response.agent = convertUserToAgent(agentUser, agentId, agentNotes);
  response.agreements = transaction.brokerageTransactionAgreements;
  response.documents = transaction.brokerageTransactionDocuments.map(
    (txDoc) => {
      const document = documents.find((doc) => doc.id === txDoc.documentId);
      return {
        ...txDoc,
        pageCount: document?.documentPages,
      };
    },
  );
  response.mortgageAddendum = transaction.mortgageAddendum
    ? (transaction.mortgageAddendum as MortgageAddendum)
    : undefined;
  return response;
}
