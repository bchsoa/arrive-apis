import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Body,
  Param,
  HttpCode,
} from '@nestjs/common';
import { CommunicationConsentsService } from './communication-consents.service';
import {
  CreateCommunicationConsentRequest,
  UpdateCommunicationConsentRequest,
  CreateCommunicationConsentResponse,
  GetCommunicationConsentResponse,
} from '@hsoa/hsoa-api-auth';

@Controller('/api/v1/auth/communication-consents')
export class CommunicationConsentsController {
  constructor(
    private readonly communicationConsentsService: CommunicationConsentsService,
  ) {}

  @Post()
  @HttpCode(201)
  async create(
    @Body() request: CreateCommunicationConsentRequest,
  ): Promise<CreateCommunicationConsentResponse> {
    return this.communicationConsentsService.create(request);
  }

  @Get('user/:userId')
  async findByUserId(
    @Param('userId') userId: string,
  ): Promise<GetCommunicationConsentResponse> {
    return this.communicationConsentsService.findByUserId(userId);
  }

  @Patch('user/:userId')
  @HttpCode(200)
  async update(
    @Param('userId') userId: string,
    @Body() request: UpdateCommunicationConsentRequest,
  ): Promise<void> {
    return this.communicationConsentsService.update(userId, request);
  }

  @Put('user/:userId')
  @HttpCode(200)
  async upsert(
    @Param('userId') userId: string,
    @Body() request: UpdateCommunicationConsentRequest,
  ): Promise<CreateCommunicationConsentResponse> {
    return this.communicationConsentsService.upsertByUserId(userId, request);
  }
}
