import { Controller, Get, Post, Body, Param, Delete } from '@nestjs/common';
import { AgreementService } from './agreement.service';
import { CreateAgreementRequest } from './models/input/create-agreement.request';
import { CreateAgreementResponse } from './models/output/create-agreement.response';
import { GetAgreementsResponse } from './models/output/get-agreements.response';

@Controller('/api/v1/agreements')
export class AgreementController {
  constructor(private readonly agreementsService: AgreementService) {}

  @Post()
  create(
    @Body() request: CreateAgreementRequest,
  ): Promise<CreateAgreementResponse> {
    return this.agreementsService.create(request);
  }

  @Get()
  findAll(): GetAgreementsResponse {
    return this.agreementsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.agreementsService.findOne(+id);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.agreementsService.remove(+id);
  }
}
