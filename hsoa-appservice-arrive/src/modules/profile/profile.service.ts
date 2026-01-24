import { Injectable, HttpException, NotFoundException } from '@nestjs/common';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import {
  handleMicroserviceError,
  withMicroserviceErrorHandling,
} from '@hsoa/hsoa-library-commons';
import {
  UserClient,
  GetUserResponse,
  User,
  CommunicationConsentClient,
} from '@hsoa/hsoa-api-auth';
import { AgentClient, CreateAgentRequest } from '@hsoa/hsoa-api-brokerage';
import { CompleteProfileRequest } from './dto/complete-profile.request';
import { CompleteProfileResponse } from './dto/complete-profile.response';
import { GetProfileResponse } from './dto/get-profile.response';

@Injectable()
export class ProfileService {
  constructor(
    private readonly userClient: UserClient,
    private readonly agentClient: AgentClient,
    private readonly consentClient: CommunicationConsentClient,
    private readonly logger: LoggerService,
  ) {}

  async getProfile(userId: string): Promise<GetProfileResponse | null> {
    try {
      const userResponse = await this.userClient.findBySub(userId);

      if (!userResponse || !userResponse.user) {
        throw new NotFoundException('Profile not found');
      }

      const user = userResponse.user;
      // Use internal user ID (not Cognito sub) to find agent
      const agent = await this.agentClient.findByUserId(user.id);

      return {
        userId: user.sub || userId,
        firstName: user.firstName ?? '',
        lastName: user.lastName ?? '',
        email: user.email,
        phone: user.phone ?? '',
        address1: user.profile?.address1,
        address2: user.profile?.address2,
        city: user.profile?.city,
        state: user.profile?.state,
        postalCode: user.profile?.postalCode,
        agentId: agent?.id,
        companyId: agent?.companyId,
        licenseNumber: agent?.licenseNumber,
        licenseState: agent?.licenseState,
        commissionPercentage: agent?.commissionPercentage,
        profileCompleted: !!agent,
      };
    } catch {
      throw new NotFoundException('Profile not found');
    }
  }

  async completeUserProfile(
    request: CompleteProfileRequest,
  ): Promise<CompleteProfileResponse> {
    const existingUser = await this.findAndValidateUser(request.userId);
    await this.updateUserInformation(existingUser.user, request);
    const agentId = await this.createOrUpdateAgentProfile(existingUser.user.id);

    return {
      userId: request.userId,
      agentId,
      message: 'Profile completed successfully',
    };
  }

  private async findAndValidateUser(userId: string): Promise<GetUserResponse> {
    let user: GetUserResponse;

    try {
      user = await this.userClient.findBySub(userId);
    } catch (error: unknown) {
      handleMicroserviceError(error, {
        operation: 'User lookup',
        resourceId: userId,
        userMessage: 'Failed to retrieve user information',
        logger: this.logger,
        logContext: ProfileService.name,
        handleNotFound: () => {
          this.logger.warn(
            `User not found with sub: ${userId}`,
            ProfileService.name,
          );
          throw new NotFoundException(
            'User not found. Please ensure you have completed authentication.',
          );
        },
      });
    }

    if (!user?.user) {
      throw new NotFoundException('User data is incomplete');
    }

    return user;
  }

  private async updateUserInformation(
    user: User,
    request: CompleteProfileRequest,
  ): Promise<void> {
    user.firstName = request.firstName;
    user.lastName = request.lastName;
    user.phone = request.phone;

    try {
      await this.userClient.update(user.id, user);
    } catch (error: unknown) {
      handleMicroserviceError(error, {
        operation: 'User update',
        resourceId: user.id,
        userMessage: 'Failed to update user information. Please try again.',
        logger: this.logger,
        logContext: ProfileService.name,
      });
    }
  }

  private async createOrUpdateAgentProfile(userId: string): Promise<string> {
    const agentRequest: CreateAgentRequest = {
      userId,
      createdBy: 'system-jit',
    };

    try {
      const agentResponse = await this.agentClient.createOrUpdate(agentRequest);
      return agentResponse.id;
    } catch (error: unknown) {
      handleMicroserviceError(error, {
        operation: 'Agent creation',
        resourceId: userId,
        userMessage: 'Failed to complete agent profile',
        logger: this.logger,
        logContext: ProfileService.name,
        handleBadRequest: () => {
          const errorMessage =
            error &&
            typeof error === 'object' &&
            'response' in error &&
            error.response &&
            typeof error.response === 'object' &&
            'data' in error.response &&
            error.response.data &&
            typeof error.response.data === 'object' &&
            'message' in error.response.data
              ? String(error.response.data.message)
              : 'Invalid profile data';
          this.logger.warn(
            `Invalid agent data for user ${userId}: ${errorMessage}`,
            ProfileService.name,
          );
          throw new HttpException(
            `Profile validation failed: ${errorMessage}`,
            400,
          );
        },
      });
    }
  }

  async updateTcpaConsent(
    userId: string,
    request: { phone: string; tcpaConsentGiven: boolean },
  ): Promise<void> {
    // Upsert communication consent for user
    await withMicroserviceErrorHandling(
      () =>
        this.consentClient.upsertByUserId(userId, {
          phone: request.phone,
          tcpaConsentGiven: request.tcpaConsentGiven,
        }),
      `Unable to update TCPA consent for user ${userId}`,
    );

    this.logger.log(
      `Updated TCPA consent for user ${userId}`,
      ProfileService.name,
    );
  }
}
