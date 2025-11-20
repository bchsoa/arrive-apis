import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  HttpCode,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBadRequestResponse,
} from '@nestjs/swagger';
import { AgreementService } from './agreement.service';
import { CreateAgreementRequest } from './models/input/create-agreement.request';
import { CreateAgreementResponse } from './models/output/create.agreement.response';
import { GetAgreementsResponse } from './models/output/get.agreements.response';
import { GetAgreementResponse } from './models/output/get.agreement.response';
import { LocationHeaderInterceptor } from '@hsoa/hsoa-library-commons';

@ApiTags('Agreements')
@Controller('/api/v1/agreements')
export class AgreementController {
  constructor(private readonly agreementsService: AgreementService) {}

  @Post()
  @HttpCode(201)
  @UseInterceptors(new LocationHeaderInterceptor('/api/v1/agreements'))
  @ApiOperation({
    summary: 'Create a new agreement',
    description: 'Creates a new agreement with buyer information',
  })
  @ApiResponse({
    status: 201,
    description:
      'Agreement created successfully. Location header contains the URL of the created resource.',
  })
  @ApiBadRequestResponse({ description: 'Invalid input data' })
  async create(
    @Body() request: CreateAgreementRequest,
  ): Promise<CreateAgreementResponse> {
    return this.agreementsService.create(request);
  }

  @Get()
  @ApiOperation({
    summary: 'Get all agreements',
    description: 'Retrieves a list of all agreements',
  })
  @ApiResponse({
    status: 200,
    description: 'List of agreements retrieved successfully',
    type: GetAgreementsResponse,
  })
  findAll(): Promise<GetAgreementsResponse> {
    return this.agreementsService.findAll();
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get agreement by ID',
    description: 'Retrieves a specific agreement by its hashed ID',
  })
  @ApiParam({
    name: 'id',
    description: 'Hashed agreement ID (combines buyer ID and transaction ID)',
    example: 'abc123xyz',
  })
  @ApiResponse({
    status: 200,
    description: 'Agreement retrieved successfully',
    type: GetAgreementResponse,
  })
  @ApiBadRequestResponse({
    description:
      'Invalid or malformed agreement ID, or buyer/agent party not found',
  })
  findById(@Param('id') id: string) {
    return this.agreementsService.findOne(id);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Delete agreement',
    description: 'Removes an agreement by ID',
  })
  @ApiParam({
    name: 'id',
    description: 'Agreement ID',
    example: '123',
  })
  @ApiResponse({
    status: 200,
    description: 'Agreement deleted successfully',
    type: String,
  })
  remove(@Param('id') id: string) {
    return this.agreementsService.remove(+id);
  }
}
