import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { ConfigService } from '@hsoa/hsoa-library-config';
import { LoggerService } from '@hsoa/hsoa-library-logging';

@Injectable()
export class PhmLambdaClient {
  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
    private readonly logger: LoggerService,
  ) {
    const docusignConfig = this.config.getDocuSignConfig('arrive');
    this.lambdaUrl = docusignConfig.phmLambdaUrl;
  }

  private readonly lambdaUrl: string;

  /**
   * Send mortgage questionnaire data to PHM Lambda
   * @param phmSurveyData - The stored PHM survey data from all buyers
   * @param transactionId - The transaction ID
   */
  async sendMortgageQuestionnaire(
    phmSurveyData: Record<string, any>,
    transactionId: string,
  ): Promise<void> {
    try {
      this.logger.log(
        `[SendToPhmLambda] Calling PHM Lambda for transaction ${transactionId} at ${this.lambdaUrl}`,
        PhmLambdaClient.name,
      );
      this.logger.log(
        `[SendToPhmLambda] Payload: ${JSON.stringify(phmSurveyData)}`,
        PhmLambdaClient.name,
      );

      const response = await firstValueFrom(
        this.http.post(this.lambdaUrl, phmSurveyData, {
          headers: {
            'Content-Type': 'application/json',
          },
          timeout: 10000, // 10 second timeout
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
      this.logger.error(
        `[SendToPhmLambda] Lambda call failed: ${errorMessage}`,
        errorStack,
        PhmLambdaClient.name,
      );
      throw error;
    }
  }
}
