import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Patch,
  Delete,
  HttpCode,
  UseInterceptors,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import {
  CreateEsignDocumentRequest,
  UpdateEsignDocumentRequest,
  CreateEsignDocumentResponse,
  GetEsignDocumentsResponse,
  GetEsignDocumentResponse,
  EsignDocumentOperations,
} from '@hsoa/hsoa-api-documents';
import { LocationHeaderInterceptor } from '@hsoa/hsoa-library-commons';
import { EsignDocumentsService } from './esign-documents.service';

@ApiTags('ESign Documents')
@Controller('/api/v1/esign-documents')
export class EsignDocumentsController implements EsignDocumentOperations {
  constructor(private readonly esignDocumentsService: EsignDocumentsService) {}

  @Post()
  @HttpCode(201)
  @UseInterceptors(new LocationHeaderInterceptor('/api/v1/esign-documents'))
  @ApiOperation({ summary: 'Create new esign document' })
  @ApiResponse({
    status: 201,
    description: 'ESign document created',
  })
  async create(
    @Body() request: CreateEsignDocumentRequest,
  ): Promise<CreateEsignDocumentResponse> {
    return await this.esignDocumentsService.create(request);
  }

  @Get()
  @ApiOperation({ summary: 'Get all esign documents' })
  @ApiResponse({
    status: 200,
    description: 'List of esign documents',
  })
  async findAll(): Promise<GetEsignDocumentsResponse> {
    console.log('get an esign documents');
    return await this.esignDocumentsService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get esign document by ID' })
  @ApiParam({ name: 'id', description: 'ESign document ID' })
  @ApiResponse({
    status: 200,
    description: 'ESign document details',
  })
  @ApiResponse({ status: 404, description: 'ESign document not found' })
  async findOne(@Param('id') id: string): Promise<GetEsignDocumentResponse> {
    return await this.esignDocumentsService.findOne(id);
  }

  @Patch(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Update esign document' })
  @ApiParam({ name: 'id', description: 'ESign document ID' })
  @ApiResponse({ status: 204, description: 'ESign document updated' })
  @ApiResponse({ status: 404, description: 'ESign document not found' })
  async update(
    @Param('id') id: string,
    @Body() request: UpdateEsignDocumentRequest,
  ): Promise<void> {
    return this.esignDocumentsService.update(id, { ...request });
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete esign document' })
  @ApiParam({ name: 'id', description: 'ESign document ID' })
  @ApiResponse({ status: 204, description: 'ESign document deleted' })
  @ApiResponse({ status: 404, description: 'ESign document not found' })
  async remove(@Param('id') id: string): Promise<void> {
    return this.esignDocumentsService.remove(id);
  }
}
