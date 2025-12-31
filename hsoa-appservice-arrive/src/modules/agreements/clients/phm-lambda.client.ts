import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { ConfigService } from '@hsoa/hsoa-library-config';

export interface PhmLambdaPayload {
  hasExistingMortgageCompany?: boolean | null;
  interestedInLowerPayment?: boolean | null;
  willFinance?: boolean | null;
}

@Injectable()
export class PhmLambdaClient {
  private readonly logger = new Logger(PhmLambdaClient.name);
  private readonly lambdaUrl: string;

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {
    const docusignConfig = this.config.getDocuSignConfig('arrive');
    this.lambdaUrl = docusignConfig.phmLambdaUrl;
  }

  /**
   * Send mortgage questionnaire data to PHM Lambda (fire-and-forget)
   */
  async sendMortgageQuestionnaire(data: PhmLambdaPayload): Promise<void> {
    try {
      this.logger.log(
        `[SendToPhmLambda] Calling PHM Lambda at ${this.lambdaUrl}`,
      );
      this.logger.log(`[SendToPhmLambda] Payload: ${JSON.stringify(data)}`);

      const response = await firstValueFrom(
        this.http.post(this.lambdaUrl, data, {
          headers: {
            'Content-Type': 'application/json',
          },
          timeout: 10000, // 10 second timeout
        }),
      );

      this.logger.log(
        `[SendToPhmLambda] Lambda response status: ${response.status}`,
      );
      this.logger.log(
        `[SendToPhmLambda] Lambda response body: ${JSON.stringify(response.data)}`,
      );
    } catch (error) {
      this.logger.error(
        `[SendToPhmLambda] Lambda call failed: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }
}
