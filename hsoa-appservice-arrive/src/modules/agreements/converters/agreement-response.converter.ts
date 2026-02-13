import { Injectable } from '@nestjs/common';
import { Buyer } from '../models/buyer.model';
import { GetAgreementResponse } from '../models/output/get.agreement.response';
import { BrokerageTransaction, Party } from '@hsoa/hsoa-api-brokerage';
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

@Injectable()
export class AgreementResponseConverter {
  convertTransactionToAgreementResponse(
    transaction: BrokerageTransaction,
    agentParty: Party,
    buyerParty: Party,
    coBuyerParties: {
      coBuyer: Party;
      signedAt?: Date;
      tcpaConsentGiven: boolean | null;
    }[] = [],
    documents: Document[],
    buyerSignedAt?: Date,
    buyerTcpaConsentGiven: boolean | null = null,
    currentBuyerUserId?: string,
  ): GetAgreementResponse {
    const response = new GetAgreementResponse();
    response.transactionId = transaction.id;

    const agentNotes = extractAgentNotes(
      transaction.brokerageTransactionAgreements,
    );

    response.agent = {
      id: agentParty.id,
      firstName: agentParty.firstName,
      middleName: undefined,
      lastName: agentParty.lastName,
      email: agentParty.email,
      phone: agentParty.phone ?? '',
      notes: agentNotes ?? '',
    };

    const buyer: Buyer = {
      id: buyerParty.id,
      userId: buyerParty.userId,
      firstName: buyerParty.firstName ?? '',
      middleName: undefined,
      lastName: buyerParty.lastName ?? '',
      email: buyerParty.email,
      phone: buyerParty.phone ?? '',
      addressOne: buyerParty.address1,
      addressTwo: buyerParty.address2 ?? '',
      city: buyerParty.city,
      state: buyerParty.state,
      postalCode: buyerParty.postalCode,
      signedAt: buyerSignedAt,
      coBuyers: [],
      tcpaConsentGiven: buyerTcpaConsentGiven ?? false,
      tcpaConsentExists: buyerTcpaConsentGiven !== null,
    };

    for (const coBuyerParty of coBuyerParties) {
      const coBuyer: Buyer = {
        id: coBuyerParty.coBuyer.id,
        userId: coBuyerParty.coBuyer.userId,
        firstName: coBuyerParty.coBuyer.firstName ?? '',
        middleName: undefined,
        lastName: coBuyerParty.coBuyer.lastName ?? '',
        email: coBuyerParty.coBuyer.email,
        phone: coBuyerParty.coBuyer.phone ?? '',
        addressOne: coBuyerParty.coBuyer.address1,
        addressTwo: coBuyerParty.coBuyer.address2 ?? '',
        city: coBuyerParty.coBuyer.city,
        state: coBuyerParty.coBuyer.state,
        postalCode: coBuyerParty.coBuyer.postalCode,
        signedAt: coBuyerParty.signedAt,
        coBuyers: [],
        tcpaConsentGiven: coBuyerParty.tcpaConsentGiven ?? false,
        tcpaConsentExists: coBuyerParty.tcpaConsentGiven !== null,
      };

      buyer.coBuyers.push(coBuyer);
    }

    response.currentBuyerUserId = currentBuyerUserId ?? buyer.userId;

    response.buyer = buyer;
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
}
