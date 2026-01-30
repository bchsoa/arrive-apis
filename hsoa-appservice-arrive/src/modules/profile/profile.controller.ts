import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
  UseInterceptors,
  Get,
  Param,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { LocationHeaderInterceptor } from '@hsoa/hsoa-library-commons';
import { JwtAuthGuard } from '@hsoa/hsoa-library-auth';
import { ProfileService } from './profile.service';
import { CompleteProfileRequest } from './dto/complete-profile.request';
import { CompleteProfileResponse } from './dto/complete-profile.response';
import { GetProfileResponse } from './dto/get-profile.response';
import { UpdateTcpaConsentRequest } from './dto/update-tcpa-consent.request';

@ApiTags('Profile')
@Controller('/api/v1/profile')
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @Get(':userId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get user profile by Cognito user ID (sub)' })
  @ApiResponse({
    status: 200,
    description: 'User profile found',
    type: GetProfileResponse,
  })
  @ApiResponse({
    status: 404,
    description: 'User profile not found',
  })
  async getProfile(
    @Param('userId') userId: string,
  ): Promise<GetProfileResponse | null> {
    return this.profileService.getProfile(userId);
  }

  @Post('complete')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(new LocationHeaderInterceptor('/api/v1/profile'))
  @ApiOperation({
    summary: 'Complete user profile with agent and company details',
  })
  @ApiResponse({
    status: 201,
    description: 'Profile completed successfully',
    type: CompleteProfileResponse,
  })
  async completeUserProfile(
    @Body() request: CompleteProfileRequest,
  ): Promise<CompleteProfileResponse> {
    return this.profileService.completeUserProfile(request);
  }

  @Post('buyers/:userId/tcpa-consent')
  // No auth guard - buyer accesses via hash URL, not authenticated
  @HttpCode(200)
  @ApiOperation({
    summary: 'Update buyer TCPA consent',
    description: 'Allows a buyer to provide TCPA consent for communications',
  })
  @ApiParam({
    name: 'userId',
    description: 'Buyer user ID (from agreement hash)',
    example: '019b7f7e-8cbd-706a-a0c8-54aa169beba7',
  })
  @ApiResponse({
    status: 200,
    description: 'TCPA consent updated successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'User not found',
  })
  async updateBuyerTcpaConsent(
    @Param('userId') userId: string,
    @Body() request: UpdateTcpaConsentRequest,
  ): Promise<void> {
    return this.profileService.updateBuyerTcpaConsent(userId, request);
  }

  @Post('agents/:userId/tcpa-consent')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Update agent TCPA consent',
    description: 'Allows an agent to provide TCPA consent for communications',
  })
  @ApiParam({
    name: 'userId',
    description: 'Agent user ID',
    example: '548874b8-d021-707b-d0c6-5a844aba6d98',
  })
  @ApiResponse({
    status: 200,
    description: 'TCPA consent updated successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'User not found',
  })
  async updateAgentTcpaConsent(
    @Param('userId') userId: string,
    @Body() request: UpdateTcpaConsentRequest,
  ): Promise<void> {
    return this.profileService.updateAgentTcpaConsent(userId, request);
  }
}
