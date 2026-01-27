import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Body,
  Param,
  HttpCode,
  UseInterceptors,
} from '@nestjs/common';
import { CommunicationConsentsService } from './communication-consents.service';
import {
  CreateCommunicationConsentRequest,
  UpdateCommunicationConsentRequest,
  CreateCommunicationConsentResponse,
  GetCommunicationConsentResponse,
  CommunicationConsentsOperations,
} from '@hsoa/hsoa-api-auth';
import { LocationHeaderInterceptor } from '@hsoa/hsoa-library-commons';

@Controller('/api/v1/auth/communication-consents')
export class CommunicationConsentsController
  implements CommunicationConsentsOperations
{
  constructor(
    private readonly communicationConsentsService: CommunicationConsentsService,
  ) {}

  @Post()
  @HttpCode(201)
  @UseInterceptors(
    new LocationHeaderInterceptor('/api/v1/auth/communication-consents'),
  )
  async create(
    @Body() request: CreateCommunicationConsentRequest,
  ): Promise<CreateCommunicationConsentResponse> {
    return this.communicationConsentsService.create(request);
  }

  @Get('users/:userId')
  async findByUserId(
    @Param('userId') userId: string,
  ): Promise<GetCommunicationConsentResponse> {
    return this.communicationConsentsService.findByUserId(userId);
  }

  @Patch('users/:userId')
  @HttpCode(200)
  async update(
    @Param('userId') userId: string,
    @Body() request: UpdateCommunicationConsentRequest,
  ): Promise<void> {
    return this.communicationConsentsService.update(userId, request);
  }

  @Put('users/:userId')
  @HttpCode(200)
  async upsertByUserId(
    @Param('userId') userId: string,
    @Body() request: UpdateCommunicationConsentRequest,
  ): Promise<CreateCommunicationConsentResponse> {
    return this.communicationConsentsService.upsertByUserId(userId, request);
  }
}
