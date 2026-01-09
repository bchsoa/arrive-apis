import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { ConfigService } from '@hsoa/hsoa-library-config';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import { PhmPayloadData } from '../types/phm-payload.types';

@Injectable()
export class PhmLambdaClient {
  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
    private readonly logger: LoggerService,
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
      this.logger.log(
        `[SendToPhmLambda] Calling PHM Lambda for transaction ${payloadData.transactionId} at ${this.lambdaUrl}`,
        PhmLambdaClient.name,
      );

      if (payloadData.buyers.length > 0) {
        this.logger.log(
          `[SendToPhmLambda] First buyer - email: "${payloadData.buyers[0].email}", firstName: "${payloadData.buyers[0].firstName}"`,
        );
      }

      const payload = this.buildPhmPayload(payloadData);

      this.logger.log(
        `[SendToPhmLambda] Payload: ${JSON.stringify(payload)}`,
        PhmLambdaClient.name,
      );
      this.logger.log(
        `[SendToPhmLambda] Built payload - agent_email: "${payload.agent_email}", buyer_email: "${payload.buyer_email}"`,
      );
      this.logger.log(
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

      this.logger.log(
        `[SendToPhmLambda] Lambda response status: ${response.status}`,
        PhmLambdaClient.name,
      );
      this.logger.log(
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

    const payload: Record<string, any> = {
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
}
