import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  UseInterceptors,
} from '@nestjs/common';
import {
  CreatePartyRequest,
  UpdatePartyRequest,
  CreatePartyResponse,
  GetPartyResponse,
  GetPartiesResponse,
  PartyOperations,
  DeletePartiesRequest,
} from '@hsoa/hsoa-api-brokerage';
import { LocationHeaderInterceptor } from '@hsoa/hsoa-library-commons';
import { PartiesService } from './parties.service';

@Controller('/api/v1/brokerages/parties')
export class PartiesController implements PartyOperations {
  constructor(private readonly partiesService: PartiesService) {}

  @Post()
  @HttpCode(201)
  @UseInterceptors(new LocationHeaderInterceptor('/api/v1/brokerages/parties'))
  async create(
    @Body() request: CreatePartyRequest,
  ): Promise<CreatePartyResponse> {
    return await this.partiesService.create(request);
  }

  @Get()
  async findAll(): Promise<GetPartiesResponse> {
    return await this.partiesService.findAll();
  }

  @Get('transaction/:transactionId')
  async findByTransactionId(
    @Param('transactionId') transactionId: string,
  ): Promise<GetPartiesResponse> {
    return await this.partiesService.findByTransactionId(transactionId);
  }

  @Get(':id')
  async findOne(@Param('id') id: string): Promise<GetPartyResponse> {
    return await this.partiesService.findOne(id);
  }

  @Patch(':id')
  @HttpCode(204)
  async update(
    @Param('id') id: string,
    @Body() request: UpdatePartyRequest,
  ): Promise<void> {
    await this.partiesService.update({ ...request, id });
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('id') id: string): Promise<void> {
    await this.partiesService.remove(id);
  }

  @Post('delete')
  @HttpCode(204)
  async delete(@Body() request: DeletePartiesRequest): Promise<void> {
    await this.partiesService.delete(request);
  }
}
