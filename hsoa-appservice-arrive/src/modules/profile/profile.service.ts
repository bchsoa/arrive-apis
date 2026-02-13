import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import { withMicroserviceErrorHandling } from '@hsoa/hsoa-library-commons';
import {
  UserClient,
  GetUserResponse,
  User,
  CommunicationConsentClient,
} from '@hsoa/hsoa-api-auth';
import {
  AgentClient,
  CreateAgentRequest,
  GetAgentResponse,
} from '@hsoa/hsoa-api-brokerage';
import { CompleteProfileRequest } from './dto/complete-profile.request';
import { CompleteProfileResponse } from './dto/complete-profile.response';
import { GetProfileResponse } from './dto/get-profile.response';
import { AxiosError } from 'axios';

@Injectable()
export class ProfileService {
  constructor(
    private readonly userClient: UserClient,
    private readonly agentClient: AgentClient,
    private readonly consentClient: CommunicationConsentClient,
    private readonly logger: LoggerService,
  ) {}

  async getProfileBySub(sub: string): Promise<GetProfileResponse | null> {
    // Fetch user - will throw NotFoundException if not found (404)
    const userResponse = await withMicroserviceErrorHandling<GetUserResponse>(
      () => this.userClient.findBySub(sub),
      `[getProfileBySub] - Failed to retrieve user profile with sub: ${sub}`,
      this.logger,
      ProfileService.name,
    );

    const user = userResponse.user;

    // Use internal user ID (not Cognito sub) to find agent
    // Agent may not exist yet (profile incomplete), so handle 404 gracefully
    let agent: GetAgentResponse | null;
    try {
      agent = await withMicroserviceErrorHandling<GetAgentResponse | null>(
        () => this.agentClient.findByUserId(user.id),
        `Failed to retrieve agent profile for user ${user.id}`,
        this.logger,
        ProfileService.name,
      );
    } catch (error: unknown) {
      // If agent doesn't exist (404), that's OK - profile is just incomplete
      if (error instanceof NotFoundException) {
        agent = null;
      } else {
        // Other errors (500, 400, etc.) should bubble up
        throw error;
      }
    }

    // Check TCPA consent status using database user ID
    const tcpaConsentGiven = await this.getTcpaConsentStatus(user.id);

    if (!user.sub) {
      throw new InternalServerErrorException(
        'Agent profile does not have associated sub',
      );
    }

    return {
      userId: user.id,
      firstName: user.firstName ?? '',
      lastName: user.lastName ?? '',
      email: user.email,
      phone: user.phone ?? '',
      address1: user.profile?.address1,
      address2: user.profile?.address2,
      city: user.profile?.city,
      state: user.profile?.state,
      postalCode: user.profile?.postalCode,
      agentId: agent?.agent.id,
      officeName: agent?.agent.offices?.[0].name,
      companyId: agent?.agent.company?.id,
      licenseNumber: agent?.agent.license?.licenseNumber,
      licenseState: agent?.agent.license?.licenseState,
      commissionPercentage: agent?.agent.commissionPercentage,
      communicationPreference: agent?.agent.communicationPreference,
      flatFeeCommission: agent?.agent.flatFeeCommission,
      profileCompleted: !!agent,
      tcpaConsentGiven: tcpaConsentGiven ?? false,
      tcpaConsentExists: tcpaConsentGiven !== null,
    };
  }

  async completeUserProfile(
    request: CompleteProfileRequest,
  ): Promise<CompleteProfileResponse> {
    const existingUser = await this.findAndValidateUser(request.sub);
    await this.updateUserInformation(existingUser.user, request);
    const agentId = await this.createOrUpdateAgentProfile(
      existingUser.user.id,
      request,
    );

    return {
      userId: request.sub,
      agentId,
      message: 'Profile completed successfully',
    };
  }

  private async findAndValidateUser(sub: string): Promise<GetUserResponse> {
    const user = await withMicroserviceErrorHandling<GetUserResponse>(
      () => this.userClient.findBySub(sub),
      `[findAndValidateUser] - Failed to retrieve user information for user with sub: ${sub}`,
      this.logger,
      ProfileService.name,
    );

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

    await withMicroserviceErrorHandling(
      () => this.userClient.update(user.id, user),
      `Failed to update user information for ${user.id}`,
      this.logger,
      ProfileService.name,
    );
  }

  private async createOrUpdateAgentProfile(
    userId: string,
    request: CompleteProfileRequest,
  ): Promise<string> {
    const agentRequest: CreateAgentRequest = {
      userId,
      createdBy: 'system-jit',
      companyId: request.companyId,
      licenseNumber: request.licenseNumber,
      licenseState: request.licenseState,
      commissionPercentage: request.commissionPercentage,
      communicationPreference: request.communicationPreference,
      flatFeeCommission: request.flatFeeCommission,
    };

    const agentResponse = await withMicroserviceErrorHandling(
      () => this.agentClient.createOrUpdate(agentRequest),
      `Failed to create or update agent profile for user ${userId}`,
      this.logger,
      ProfileService.name,
    );

    return agentResponse.id;
  }

  async updateAgentTcpaConsent(
    cognitoSub: string,
    request: { phone?: string; tcpaConsentGiven: boolean },
  ): Promise<void> {
    const userResponse = await withMicroserviceErrorHandling(
      () => this.userClient.findBySub(cognitoSub),
      `User with Cognito sub ${cognitoSub} not found`,
      this.logger,
      ProfileService.name,
    );

    const databaseUserId = userResponse.user.id;

    await withMicroserviceErrorHandling(
      () =>
        this.consentClient.upsertByUserId(databaseUserId, {
          phone: request.phone,
          tcpaConsentGiven: request.tcpaConsentGiven,
        }),
      `Unable to update TCPA consent for user ${databaseUserId}`,
    );

    this.logger.log(
      `Updated TCPA consent for agent ${databaseUserId} (Cognito sub: ${cognitoSub})`,
      ProfileService.name,
    );
  }

  async updateBuyerTcpaConsent(
    userId: string,
    request: { phone?: string; tcpaConsentGiven: boolean },
  ): Promise<void> {
    await withMicroserviceErrorHandling(
      () => this.userClient.findOne(userId),
      `Buyer user with ID ${userId} not found`,
      this.logger,
      ProfileService.name,
    );

    await withMicroserviceErrorHandling(
      () =>
        this.consentClient.upsertByUserId(userId, {
          phone: request.phone,
          tcpaConsentGiven: request.tcpaConsentGiven,
        }),
      `Unable to update TCPA consent for buyer ${userId}`,
      this.logger,
      ProfileService.name,
    );

    this.logger.log(
      `Updated TCPA consent for buyer ${userId}`,
      ProfileService.name,
    );
  }

  async getTcpaConsentStatus(userId: string): Promise<boolean | null> {
    try {
      const consentResponse = await this.consentClient.findByUserId(userId);
      return consentResponse.consent.tcpaConsentGiven;
    } catch (e) {
      if (e instanceof AxiosError && e.status == 404) {
        return null;
      }

      return false;
    }
  }
}
