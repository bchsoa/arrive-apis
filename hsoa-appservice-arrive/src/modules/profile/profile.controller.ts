import { Controller, Post, Body, HttpCode, HttpStatus, UseInterceptors } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { LocationHeaderInterceptor } from '@hsoa/hsoa-library-commons';
import { ProfileService } from './profile.service';
import { CompleteProfileRequest } from './dto/complete-profile.request';
import { CompleteProfileResponse } from './dto/complete-profile.response';

@ApiTags('Profile')
@Controller('/api/v1/profile')
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @Post('complete')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(new LocationHeaderInterceptor('/api/v1/profile'))
  @ApiOperation({ summary: 'Complete user profile with agent and company details' })
  @ApiResponse({
    status: 201,
    description: 'Profile completed successfully',
    type: CompleteProfileResponse,
  })
  async completeProfile(
    @Body() request: CompleteProfileRequest,
  ): Promise<CompleteProfileResponse> {
    return this.profileService.completeProfile(request);
  }
}
