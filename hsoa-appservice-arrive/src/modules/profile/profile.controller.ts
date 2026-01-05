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
} from '@nestjs/swagger';
import { LocationHeaderInterceptor } from '@hsoa/hsoa-library-commons';
import { JwtAuthGuard } from '@hsoa/hsoa-library-auth';
import { ProfileService } from './profile.service';
import { CompleteProfileRequest } from './dto/complete-profile.request';
import { CompleteProfileResponse } from './dto/complete-profile.response';
import { GetProfileResponse } from './dto/get-profile.response';

@ApiTags('Profile')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('/api/v1/profile')
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @Get(':userId')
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
}
