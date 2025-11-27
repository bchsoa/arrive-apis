import { Injectable, NotFoundException, HttpException } from '@nestjs/common';
import { UserClient } from '@hsoa/hsoa-api-auth';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { AxiosResponse } from 'axios';
import { firstValueFrom } from 'rxjs';
import { CompleteProfileRequest } from './dto/complete-profile.request';
import { CompleteProfileResponse } from './dto/complete-profile.response';

@Injectable()
export class ProfileService {
  private brokerageServiceUrl: string;

  constructor(
    private readonly userClient: UserClient,
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    const baseUrl = this.configService.get<string>('BROKERAGE_SERVICE_URL') || 'http://localhost:3100';
    this.brokerageServiceUrl = baseUrl;
  }

  async completeProfile(request: CompleteProfileRequest): Promise<CompleteProfileResponse> {
    try {
      // 1. Update or create user in auth service
      let authUser;
      try {
        const userResponse = await this.userClient.findBySub(request.userId);
        authUser = userResponse.user;
      } catch (error) {
        // User doesn't exist, create them
        const createResponse = await this.userClient.create({
          provider: 'cognito',
          username: request.email,
          password: 'temp', // Will be managed by Cognito
          firstName: request.firstName,
          lastName: request.lastName,
          email: request.email,
          phone: request.phone,
          address: request.address || '',
          sourceSystem: 'ARRIVE',
          verified: false,
          enabled: true,
        });
        authUser = createResponse;
      }

      // 2. Create or update agent in brokerage service
      const agentResponse: AxiosResponse<{ id: string }> = await firstValueFrom(
        this.httpService.post(
          `${this.brokerageServiceUrl}/api/v1/brokerages/agents`,
          {
            userId: request.userId,
            companyId: request.companyId,
            commissionPercentage: request.commissionPercentage,
            licenseNumber: request.licenseNumber,
            licenseState: request.licenseState,
          },
        ),
      );

      return {
        userId: request.userId,
        agentId: agentResponse.data.id,
        message: 'Profile completed successfully',
      };
    } catch (error) {
      if (error.response) {
        throw new HttpException(
          error.response.data.message || 'Failed to complete profile',
          error.response.status,
        );
      }
      throw error;
    }
  }
}
