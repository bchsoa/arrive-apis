/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { Injectable, HttpException, NotFoundException } from '@nestjs/common';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import { UserClient } from '@hsoa/hsoa-api-auth';
import { AgentClient, CreateAgentRequest } from '@hsoa/hsoa-api-brokerage';
import { CompleteProfileRequest } from './dto/complete-profile.request';
import { CompleteProfileResponse } from './dto/complete-profile.response';
import { GetProfileResponse } from './dto/get-profile.response';

@Injectable()
export class ProfileService {
  constructor(
    private readonly userClient: UserClient,
    private readonly agentClient: AgentClient,
    private readonly logger: LoggerService,
  ) {}

  async getProfile(userId: string): Promise<GetProfileResponse | null> {
    try {
      const userResponse = await this.userClient.findBySub(userId);

      if (!userResponse || !userResponse.user) {
        throw new NotFoundException('Profile not found');
      }

      const user = userResponse.user;
      const agent = await this.agentClient.findByUserId(userId);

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

  async createOrUpdateProfile(
    request: CompleteProfileRequest,
  ): Promise<CompleteProfileResponse> {
    try {
      // Always create/update user data (create method now acts as upsert)
      try {
        await this.userClient.findBySub(request.userId);
        // User exists, continue
      } catch {
        try {
          await this.userClient.create({
            provider: 'cognito',
            username: request.email,
            password: 'temp',
            firstName: request.firstName,
            lastName: request.lastName,
            email: request.email,
            phone: request.phone,
            address1: request.address1,
            address2: request.address2,
            city: request.city,
            state: request.state,
            postalCode: request.postalCode,
            sourceSystem: 'ARRIVE',
            sub: request.userId,
            verified: false,
            enabled: true,
          });
        } catch (createError: unknown) {
          const errorMessage =
            createError instanceof Error
              ? createError.message
              : String(createError);
          this.logger.error(
            `User creation failed, possibly duplicate: ${errorMessage}`,
            createError instanceof Error ? createError.stack : undefined,
            // eslint-disable-next-line prettier/prettier
            ProfileService.name
          );
        }
      }

      // Only create/update agent record if agent-specific data is provided
      let agentId: string | undefined;
      if (
        request.companyId ||
        request.licenseNumber ||
        request.licenseState ||
        request.commissionPercentage
      ) {
        const agentRequest: CreateAgentRequest = {
          userId: request.userId,
        };

        if (request.companyId) agentRequest.companyId = request.companyId;
        if (request.commissionPercentage !== undefined)
          agentRequest.commissionPercentage = request.commissionPercentage;
        if (request.licenseNumber)
          agentRequest.licenseNumber = request.licenseNumber;
        if (request.licenseState)
          agentRequest.licenseState = request.licenseState;

        const agentResponse =
          await this.agentClient.createOrUpdate(agentRequest);
        agentId = agentResponse.id;
      }

      return {
        userId: request.userId,
        agentId,
        message: 'Profile completed successfully',
      };
    } catch (error: unknown) {
      const err = error as any;
      const errorMessage =
        err && typeof err.message === 'string' ? err.message : String(error);
      this.logger.error(
        `Profile creation error: ${errorMessage}`,
        err?.stack,
        // eslint-disable-next-line prettier/prettier
        ProfileService.name
      );
      throw new HttpException(
        error instanceof Error && 'response' in error
          ? (error as any).response?.data?.message || error.message
          : error instanceof Error
            ? error.message
            : 'Failed to complete profile',
        error instanceof Error && 'response' in error
          ? (error as any).response?.status || 500
          : 500,
      );
    }
  }
}
