import { Injectable, NotFoundException, HttpException } from '@nestjs/common';
import { UserClient } from '@hsoa/hsoa-api-auth';
import { AgentClient } from '@hsoa/hsoa-api-brokerage';
import { CompleteProfileRequest } from './dto/complete-profile.request';
import { CompleteProfileResponse } from './dto/complete-profile.response';
import { GetProfileResponse } from './dto/get-profile.response';

@Injectable()
export class ProfileService {
  constructor(
    private readonly userClient: UserClient,
    private readonly agentClient: AgentClient,
  ) {}

  async getProfile(userId: string): Promise<GetProfileResponse | null> {
    try {
      const userResponse = await this.userClient.findBySub(userId);
      
      if (!userResponse || !userResponse.user) {
        return null;
      }

      const user = userResponse.user;
      const agent = await this.agentClient.findByUserId(userId);
      
      return {
        userId: user.sub || userId,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
        address: user.profile?.address,
        agentId: agent?.id,
        companyId: agent?.companyId,
        licenseNumber: agent?.licenseNumber,
        licenseState: agent?.licenseState,
        commissionPercentage: agent?.commissionPercentage,
        profileCompleted: !!agent,
      };
    } catch (error) {
      return null;
    }
  }

  async createOrUpdateProfile(request: CompleteProfileRequest): Promise<CompleteProfileResponse> {
    try {
      let authUser;
      try {
        const userResponse = await this.userClient.findBySub(request.userId);
        authUser = userResponse.user;
      } catch (error) {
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

      const agentResponse = await this.agentClient.createOrUpdate({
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
