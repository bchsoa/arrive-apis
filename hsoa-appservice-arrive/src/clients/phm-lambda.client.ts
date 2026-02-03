import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { ConfigService } from '@hsoa/hsoa-library-config';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import { PhmPayloadData } from '../modules/agreements/types/phm-payload.types';
import { User, UserClient } from '@hsoa/hsoa-api-auth';
import { withMicroserviceErrorHandling } from '@hsoa/hsoa-library-commons';
import {
  BrokerageTransaction,
  GetBrokerageTransactionResponse,
  GetBrokerageTransactionsResponse,
  GetPartiesResponse,
  Party,
  PartyType,
  BrokerageTransactionClient,
  PartyClient,
  TransactionStatus,
} from '@hsoa/hsoa-api-brokerage';
import { DocusignService } from '../modules/esign/services/docusign.service';

@Injectable()
export class PhmLambdaClient {
  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
    private readonly logger: LoggerService,
    private readonly docusignService: DocusignService,
    private readonly userClient: UserClient,
    private readonly transactionClient: BrokerageTransactionClient,
    private readonly partyClient: PartyClient,
  ) {
    const docusignConfig = this.config.getDocuSignConfig('arrive');
    this.lambdaUrl = docusignConfig.phmLambdaUrl;
    this.apiKey = docusignConfig.phmLambdaApiKey;
  }

  private readonly lambdaUrl: string;
  private readonly apiKey: string | null | undefined;

  /**
   * Send mortgage questionnaire data to PHM Lambda
   * @param payloadData - Complete data needed to build PHM payload
   */
  async sendMortgageQuestionnaire(payloadData: PhmPayloadData): Promise<void> {
    try {
      this.logger.info(
        `[SendToPhmLambda] Calling PHM Lambda for transaction ${payloadData.transactionId} at ${this.lambdaUrl}`,
        PhmLambdaClient.name,
      );

      if (payloadData.buyers.length > 0) {
        this.logger.info(
          `[SendToPhmLambda] First buyer - email: "${payloadData.buyers[0].email}", firstName: "${payloadData.buyers[0].firstName}"`,
        );
      }

      const payload = this.buildPhmPayload(payloadData);

      this.logger.info(
        `[SendToPhmLambda] Payload: ${JSON.stringify(payload)}`,
        PhmLambdaClient.name,
      );
      this.logger.info(
        `[SendToPhmLambda] Built payload - agent_email: "${payload.agent_email}", buyer_email: "${payload.buyer_email}"`,
      );
      this.logger.info(
        `[SendToPhmLambda] Full Payload: ${JSON.stringify(payload)}`,
      );

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };

      if (this.apiKey) {
        headers['x-api-key'] = this.apiKey;
      }

      const response = await firstValueFrom(
        this.http.post(this.lambdaUrl, payload, {
          headers,
          timeout: 10000,
        }),
      );

      this.logger.info(
        `[SendToPhmLambda] Lambda response status: ${response.status}`,
        PhmLambdaClient.name,
      );
      this.logger.info(
        `[SendToPhmLambda] Lambda response body: ${JSON.stringify(response.data)}`,
        PhmLambdaClient.name,
      );
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      const errorStack = error instanceof Error ? error.stack : undefined;

      const httpError = error as {
        response?: { status?: number; data?: unknown };
      };
      if (httpError.response) {
        this.logger.error(
          `[SendToPhmLambda] HTTP Error - Status: ${httpError.response.status}, Data: ${JSON.stringify(httpError.response.data)}`,
        );
      }

      this.logger.error(
        `[SendToPhmLambda] Lambda call failed: ${errorMessage}`,
        errorStack,
        PhmLambdaClient.name,
      );
      throw error;
    }
  }

  /**
   * Build PHM payload matching the Lambda's expected flat structure
   */
  private buildPhmPayload(data: PhmPayloadData): Record<string, any> {
    const abadExecutionDate =
      data.buyers.length > 0
        ? data.buyers[data.buyers.length - 1].phmSurvey.submittedAt
        : null;

    const primaryBuyerSurvey =
      data.buyers.length > 0 ? data.buyers[0].phmSurvey : null;

    const primaryBuyer = data.buyers.length > 0 ? data.buyers[0] : null;

    const payload: Record<string, unknown> = {
      arrive_id: data.transactionId,
      agent_id: data.agentId,
      agent_first: data.agentFirstName,
      agent_last: data.agentLastName,
      agent_email: data.agentEmail,
      agent_phone: data.agentPhone,
      buyer_first: primaryBuyer?.firstName || null,
      buyer_last: primaryBuyer?.lastName || null,
      buyer_email: primaryBuyer?.email || null,
      buyer_number: '1',
      buyer_phone: primaryBuyer?.phone || null,
      buyer_address1: primaryBuyer?.address1 || null,
      buyer_address2: primaryBuyer?.address2 || null,
      buyer_city: primaryBuyer?.city || null,
      buyer_stateOrProvince: primaryBuyer?.state || null,
      buyer_postalCode: primaryBuyer?.postalCode || null,
      buyer_country: 'USA',
      document_id: data.envelopeId,
      buyer1_name:
        data.buyers.length > 0
          ? `${data.buyers[0].firstName || ''} ${data.buyers[0].lastName || ''}`.trim() ||
            null
          : null,
      buyer2_name:
        data.buyers.length > 1
          ? `${data.buyers[1].firstName || ''} ${data.buyers[1].lastName || ''}`.trim() ||
            null
          : null,
      buyer1_execution_date:
        data.buyers.length > 0 ? data.buyers[0].executionDate : null,
      buyer2_execution_date:
        data.buyers.length > 1 ? data.buyers[1].executionDate : null,
      baa_execution_date: data.contractSignedDate
        ? typeof data.contractSignedDate === 'string'
          ? data.contractSignedDate
          : data.contractSignedDate.toISOString()
        : null,
      contract_start_date: data.contractStartDate
        ? typeof data.contractStartDate === 'string'
          ? data.contractStartDate
          : data.contractStartDate.toISOString()
        : null,
      contract_end_date: data.contractEndDate
        ? typeof data.contractEndDate === 'string'
          ? data.contractEndDate
          : data.contractEndDate.toISOString()
        : null,
      commission_percentage: data.agentCommissionPercentage,
      willFinance: primaryBuyerSurvey?.willFinance ?? null,
      hasExistingMortgageCompany:
        primaryBuyerSurvey?.hasExistingMortgageCompany ?? null,
      interestedInLowerPayment:
        primaryBuyerSurvey?.interestedInLowerPayment ?? null,
      abad_execution_date: abadExecutionDate,
    };

    return payload;
  }

  async fetchAndSendToPhmLambda(envelopeId: string): Promise<void> {
    const transactionsResponse =
      await withMicroserviceErrorHandling<GetBrokerageTransactionsResponse>(
        () => this.transactionClient.findAll(undefined, envelopeId),
        `Transaction with envelopeId ${envelopeId} not found`,
      );

    if (
      !transactionsResponse.transactions ||
      transactionsResponse.transactions.length === 0
    ) {
      this.logger.warn(
        `[fetchAndSendToPhmLambda] Transaction with envelopeId ${envelopeId} not found in fetchAndSendToPhmLambda may be from a different environment.`,
      );
      return;
    }

    const transaction = transactionsResponse.transactions[0];

    // Get all parties to check if all buyers have submitted
    const partiesResponse =
      await withMicroserviceErrorHandling<GetPartiesResponse>(
        () => this.partyClient.findByTransactionId(transaction.id),
        `Failed to retrieve parties for transaction ${transaction.id}`,
      );

    const buyers = partiesResponse.parties.filter(
      (p) =>
        p.partyType === PartyType.BUYER || p.partyType === PartyType.COBUYER,
    );

    const existingPhmSurvey = transaction.phmSurvey || {};

    const anyBuyerSubmitted = Object.entries(existingPhmSurvey).length >= 1;
    const isTransactionComplete =
      anyBuyerSubmitted && transaction.status === TransactionStatus.COMPLETED;

    // Only send to PHM Lambda if transaction is COMPLETE (all buyers have signed and submitted)
    if (isTransactionComplete) {
      this.logger.info(
        `[fetchAndSendToPhmLambda] Transaction is COMPLETE and have mortgage survey data. Sending to PHM Lambda...`,
      );
      this.sendToPhmLambda(transaction, buyers, existingPhmSurvey).catch(
        (error) => {
          const errorMessage =
            error instanceof Error ? error.message : String(error);
          const errorStack = error instanceof Error ? error.stack : undefined;
          this.logger.error(
            `[fetchAndSendToPhmLambda] Failed to send to PHM Lambda: ${errorMessage}`,
            errorStack,
          );
        },
      );
    } else {
      this.logger.info(
        `[fetchAndSendToPhmLambda] Transaction not yet COMPLETE. PHM survey data stored but not sent to Lambda.`,
      );
    }
  }

  async sendToPhmLambda(
    transaction: BrokerageTransaction,
    buyers: Party[],
    phmSurveyData: Record<string, any>,
  ): Promise<void> {
    try {
      const { agentEmail, agentUser } = await this.fetchAgentInfo(transaction);
      const buyerUsers = await this.fetchBuyerProfiles(buyers);
      const agreements = await this.fetchTransactionAgreements(transaction);
      const executionDates = await this.fetchRecipientExecutionDates(
        transaction.envelopeId,
        buyers,
      );

      const payloadData = this.buildPhmPayloadData(
        transaction,
        { agentEmail, agentUser },
        buyers,
        buyerUsers,
        executionDates,
        agreements,
        phmSurveyData,
      );

      await withMicroserviceErrorHandling(
        () => this.sendMortgageQuestionnaire(payloadData),
        `Failed to send PHM survey data to Lambda for transaction ${transaction.id}`,
      );
    } catch (error) {
      this.logger.error(
        `[SendToPhmLambda] Error preparing PHM payload: ${error}`,
      );
      throw error;
    }
  }

  private buildPhmPayloadData(
    transaction: BrokerageTransaction,
    agentInfo: { agentEmail: string; agentUser: User },
    buyers: Party[],
    buyerUsers: User[],
    executionDates: Map<string, string | null>,
    agreements: any[],
    phmSurveyData: Record<string, any>,
  ): PhmPayloadData {
    const primaryAgreement = agreements.length > 0 ? agreements[0] : null;

    this.logger.info(
      `[BuildPhmPayloadData] Agent info - email: "${agentInfo.agentEmail}", firstName: "${agentInfo.agentUser.firstName}", phone: "${agentInfo.agentUser.phone}"`,
    );
    this.logger.info(
      `[BuildPhmPayloadData] Building payload for ${buyers.length} buyer(s) and ${buyerUsers.length} buyer user(s)`,
    );

    buyers.forEach((buyer, index) => {
      const buyerUser = buyerUsers[index];
      this.logger.info(
        `[BuildPhmPayloadData] Buyer ${index}: party.userId="${buyer.userId}", user.email="${buyerUser?.email}", user.firstName="${buyerUser?.firstName}"`,
      );
    });

    return {
      transactionId: transaction.id,
      envelopeId: transaction.envelopeId || '',
      agentId: transaction.buyerAgentId || '',
      agentEmail: agentInfo.agentEmail,
      agentFirstName: agentInfo.agentUser.firstName || null,
      agentLastName: agentInfo.agentUser.lastName || null,
      agentPhone: agentInfo.agentUser.phone || null,
      agentCommissionPercentage: null,
      contractStartDate: primaryAgreement?.startDate || null,
      contractEndDate: primaryAgreement?.endDate || null,
      contractSignedDate:
        primaryAgreement?.signedAt || transaction.contractDate || null,
      buyers: buyers.map((buyer, index) => {
        const buyerUser = buyerUsers[index];
        const buyerSurvey = phmSurveyData[buyer.userId || ''];
        const buyerUserId = buyer.userId || '';
        return {
          buyerId: buyer.id,
          firstName: buyerUser.firstName || null,
          lastName: buyerUser.lastName || null,
          email: buyerUser.email || null,
          phone: buyerUser.phone || null,
          address1: buyerUser.profile?.address1 || null,
          address2: buyerUser.profile?.address2 || null,
          city: buyerUser.profile?.city || null,
          state: buyerUser.profile?.state || null,
          postalCode: buyerUser.profile?.postalCode || null,
          executionDate: executionDates.get(buyerUserId) || null,
          phmSurvey: buyerSurvey,
        };
      }),
    };
  }

  private async fetchAgentInfo(transaction: BrokerageTransaction): Promise<{
    agentEmail: string;
    agentUser: User;
  }> {
    this.logger.info(
      `[SendToPhmLambda] Fetching agent data for agent ID: ${transaction.buyerAgentId}`,
    );

    if (!transaction.envelopeId) {
      throw new Error(
        `Transaction ${transaction.id} has no envelopeId - cannot fetch agent info`,
      );
    }

    let agentEmail = '';
    let agentUserId = '';

    if (transaction.envelopeId) {
      this.logger.info(
        `[SendToPhmLambda] Fetching DocuSign recipients to get agent info from envelope ${transaction.envelopeId}`,
      );
      const envelopeStatus = await this.docusignService.getEnvelopeStatus(
        transaction.envelopeId,
      );
      const recipients = envelopeStatus.recipients?.signers || [];

      const agentRecipient = recipients.find((r: any) =>
        r.clientUserId?.startsWith('agent-'),
      );

      if (agentRecipient) {
        agentEmail = agentRecipient.email || '';
        agentUserId = agentRecipient.clientUserId?.replace('agent-', '') || '';
        this.logger.info(
          `[SendToPhmLambda] Found agent email from DocuSign: ${agentEmail}, userId: ${agentUserId}`,
        );
      }
    }

    if (!agentEmail || !agentUserId) {
      this.logger.info(
        `[SendToPhmLambda] Agent not found in DocuSign, fetching from parties...`,
      );
      const partiesResponse =
        await withMicroserviceErrorHandling<GetPartiesResponse>(
          () => this.partyClient.findByTransactionId(transaction.id),
          `Failed to retrieve parties for transaction ${transaction.id}`,
        );

      const agentParty = partiesResponse.parties.find(
        (p) => p.partyType === PartyType.BUYER_AGENT,
      );

      if (agentParty?.userId) {
        agentUserId = agentParty.userId;
        this.logger.info(
          `[SendToPhmLambda] Found agent party with userId: ${agentUserId}`,
        );
      }
    }

    if (!agentUserId) {
      this.logger.error(
        `[SendToPhmLambda] Could not determine agent userId for transaction ${transaction.id}`,
      );
      throw new Error('Agent email is required for PHM Lambda submission');
    }

    const agentUserResponse = await withMicroserviceErrorHandling(
      () => this.userClient.findOne(agentUserId),
      `Failed to fetch agent user profile ${agentUserId}`,
    );

    const agentUser = agentUserResponse.user;

    if (!agentEmail && agentUser.email) {
      agentEmail = agentUser.email;
      this.logger.info(
        `[SendToPhmLambda] Using agent email from user profile: ${agentEmail}`,
      );
    }

    return {
      agentEmail,
      agentUser,
    };
  }

  private async fetchBuyerProfiles(buyers: Party[]): Promise<User[]> {
    this.logger.info(
      `[SendToPhmLambda] Fetching buyer user profiles for ${buyers.length} buyers`,
    );

    return Promise.all(
      buyers.map(async (buyer) => {
        if (!buyer.userId) {
          throw new Error(`Buyer ${buyer.id} has no userId assigned`);
        }
        const userResponse = await withMicroserviceErrorHandling(
          () => this.userClient.findOne(buyer.userId),
          `Failed to fetch buyer user profile ${buyer.userId}`,
        );
        return userResponse.user;
      }),
    );
  }

  private async fetchTransactionAgreements(
    transaction: BrokerageTransaction,
  ): Promise<any[]> {
    this.logger.info(
      `[SendToPhmLambda] Fetching transaction agreements for transaction ${transaction.id}`,
    );

    const transactionWithAgreements =
      await withMicroserviceErrorHandling<GetBrokerageTransactionResponse>(
        () => this.transactionClient.findOne(transaction.id),
        `Failed to fetch transaction agreements ${transaction.id}`,
      );

    return (
      transactionWithAgreements.transaction.brokerageTransactionAgreements || []
    );
  }

  private async fetchRecipientExecutionDates(
    envelopeId: string | undefined | null,
    buyers: Party[],
  ): Promise<Map<string, string | null>> {
    const executionDates: Map<string, string | null> = new Map();

    if (!envelopeId) {
      return executionDates;
    }

    this.logger.info(
      `[SendToPhmLambda] Fetching DocuSign recipients for envelope ${envelopeId}`,
    );

    const envelopeStatus =
      await this.docusignService.getEnvelopeStatus(envelopeId);
    const recipients = envelopeStatus.recipients?.signers || [];

    buyers.forEach((buyer) => {
      if (buyer.userId) {
        const clientUserId = `buyer-${buyer.userId}`;
        const recipient = recipients.find(
          (r: any) => r.clientUserId === clientUserId,
        );
        executionDates.set(buyer.userId, recipient?.signedDateTime || null);
      }
    });

    return executionDates;
  }
}
