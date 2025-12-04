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
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
} from '@nestjs/swagger';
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
@Controller('/api/v1/documents/esign')
export class EsignDocumentsController implements EsignDocumentOperations {
  constructor(private readonly esignDocumentsService: EsignDocumentsService) {}

  @Post()
  @HttpCode(201)
  @UseInterceptors(new LocationHeaderInterceptor('/api/v1/documents/esign'))
  @ApiOperation({ summary: 'Create new esign document' })
  @ApiBody({ type: CreateEsignDocumentRequest })
  @ApiResponse({
    status: 201,
    description: 'ESign document created',
    type: CreateEsignDocumentResponse,
  })
  async create(
    @Body() request: CreateEsignDocumentRequest,
  ): Promise<CreateEsignDocumentResponse> {
    const result = await this.esignDocumentsService.create({ ...request });
    return { ...result };
  }

  @Get()
  @ApiOperation({ summary: 'Get all esign documents' })
  @ApiResponse({
    status: 200,
    description: 'List of esign documents',
    type: GetEsignDocumentsResponse,
  })
  async findAll(): Promise<GetEsignDocumentsResponse> {
    const result = await this.esignDocumentsService.findAll();
    return { ...result };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get esign document by ID' })
  @ApiParam({ name: 'id', description: 'ESign document ID' })
  @ApiResponse({
    status: 200,
    description: 'ESign document details',
    type: GetEsignDocumentResponse,
  })
  @ApiResponse({ status: 404, description: 'ESign document not found' })
  async findOne(@Param('id') id: string): Promise<GetEsignDocumentResponse> {
    const result = await this.esignDocumentsService.findOne(id);
    return { ...result };
  }

  @Patch(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Update esign document' })
  @ApiParam({ name: 'id', description: 'ESign document ID' })
  @ApiBody({ type: UpdateEsignDocumentRequest })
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
