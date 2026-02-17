import {
  Controller,
  Post,
  Put,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
  UseInterceptors,
  Get,
  Param,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { LocationHeaderInterceptor } from '@hsoa/hsoa-library-commons';
import { JwtAuthGuard, AuthContextService } from '@hsoa/hsoa-library-auth';
import { ProfileService } from './profile.service';
import { UpdateProfileRequest } from './dto/update-profile.request';
import { UpdateProfileResponse } from './dto/update-profile.response';
import { GetProfileResponse } from './dto/get-profile.response';
import { UpdateTcpaConsentRequest } from './dto/update-tcpa-consent.request';

@ApiTags('Profile')
@Controller('/api/v1/profile')
export class ProfileController {
  constructor(
    private readonly profileService: ProfileService,
    private readonly authContextService: AuthContextService,
  ) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user profile' })
  @ApiResponse({
    status: 200,
    description: 'User profile found',
    type: GetProfileResponse,
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - no valid JWT token',
  })
  @ApiResponse({
    status: 404,
    description: 'User profile not found',
  })
  async getProfile(): Promise<GetProfileResponse | null> {
    const sub = this.authContextService.getSub();
    if (!sub) {
      throw new UnauthorizedException('No authenticated user');
    }
    return this.profileService.getProfileBySub(sub);
  }

  @Put()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(new LocationHeaderInterceptor('/api/v1/profile'))
  @ApiOperation({
    summary: 'Update user profile with agent and company details',
  })
  @ApiResponse({
    status: 200,
    description: 'Profile updated successfully',
    type: UpdateProfileResponse,
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - no valid JWT token',
  })
  async updateProfile(
    @Body() request: UpdateProfileRequest,
  ): Promise<UpdateProfileResponse> {
    const sub = this.authContextService.getSub();
    if (!sub) {
      throw new UnauthorizedException('No authenticated user');
    }
    return this.profileService.updateProfile(sub, request);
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

  @Post('agents/:sub/tcpa-consent')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Update agent TCPA consent',
    description: 'Allows an agent to provide TCPA consent for communications',
  })
  @ApiParam({
    name: 'sub',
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
    @Param('sub') sub: string,
    @Body() request: UpdateTcpaConsentRequest,
  ): Promise<void> {
    return this.profileService.updateAgentTcpaConsent(sub, request);
  }
}
