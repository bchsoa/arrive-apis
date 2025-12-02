import { Injectable, NotFoundException, HttpException } from '@nestjs/common';
import { UserClient } from '@hsoa/hsoa-api-auth';
import { AgentClient } from '@hsoa/hsoa-api-brokerage';
import { CompleteProfileRequest } from './dto/complete-profile.request';
import { CompleteProfileResponse } from './dto/complete-profile.response';

@Injectable()
export class ProfileService {
  constructor(
    private readonly userClient: UserClient,
    private readonly agentClient: AgentClient,
  ) {}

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
      const agentResponse = await this.agentClient.create({
        userId: request.userId,
        companyId: request.companyId,
        commissionPercentage: request.commissionPercentage,
        licenseNumber: request.licenseNumber,
        licenseState: request.licenseState,
      });

      return {
        userId: request.userId,
        agentId: agentResponse.id,
        message: 'Profile completed successfully',
      };
    } catch (error) {
      throw new HttpException(
        error.message || 'Failed to complete profile',
        error.status || 500,
      );
    }
  }
}
