import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Delete,
  HttpCode,
  UseInterceptors,
  Patch,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import {
  CreateDocumentTypeRequest,
  CreateDocumentTypeResponse,
  GetDocumentTypesResponse,
  GetDocumentTypeResponse,
  UpdateDocumentTypeRequest,
  DocumentTypeOperations,
} from '@hsoa/hsoa-api-documents';
import { LocationHeaderInterceptor } from '@hsoa/hsoa-library-commons';
import { DocumentTypesService } from './document-types.service';

@ApiTags('Document Types')
@Controller('/api/v1/documents/types')
export class DocumentTypesController implements DocumentTypeOperations {
  constructor(private readonly documentTypesService: DocumentTypesService) {}

  @Post()
  @HttpCode(201)
  @UseInterceptors(new LocationHeaderInterceptor('/api/v1/documents/types'))
  @ApiOperation({ summary: 'Create new document type' })
  @ApiResponse({
    status: 201,
    description: 'Document type created',
  })
  async create(
    @Body() request: CreateDocumentTypeRequest,
  ): Promise<CreateDocumentTypeResponse> {
    return await this.documentTypesService.create({ ...request });
  }

  @Get()
  @ApiOperation({ summary: 'Get all document types' })
  @ApiResponse({
    status: 200,
    description: 'List of document types',
  })
  async findAll(): Promise<GetDocumentTypesResponse> {
    return await this.documentTypesService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get document type by ID' })
  @ApiParam({ name: 'id', description: 'Document type ID' })
  @ApiResponse({
    status: 200,
    description: 'Document type details',
  })
  @ApiResponse({ status: 404, description: 'Document type not found' })
  async findOne(@Param('id') id: string): Promise<GetDocumentTypeResponse> {
    return await this.documentTypesService.findOne(id);
  }

  @Get('by-code/:documentTypeCode')
  @ApiOperation({ summary: 'Get document type by code' })
  @ApiParam({
    name: 'documentTypeCode',
    description: 'Document type code (e.g., BAA)',
  })
  @ApiResponse({
    status: 200,
    description: 'Document type details',
    type: GetDocumentTypeResponse,
  })
  @ApiResponse({ status: 404, description: 'Document type not found' })
  async findByDocumentTypeCode(
    @Param('documentTypeCode') documentTypeCode: string,
  ): Promise<GetDocumentTypeResponse> {
    return this.documentTypesService.findByDocumentTypeCode(documentTypeCode);
  }

  @Patch(':id')
  @HttpCode(204)
  async update(
    @Param('id') id: string,
    @Body() request: UpdateDocumentTypeRequest,
  ): Promise<void> {
    return this.documentTypesService.update(id, { ...request });
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete document type' })
  @ApiParam({ name: 'id', description: 'Document type ID' })
  @ApiResponse({ status: 204, description: 'Document type deleted' })
  @ApiResponse({ status: 404, description: 'Document type not found' })
  async remove(@Param('id') id: string): Promise<void> {
    return this.documentTypesService.remove(id);
  }
}
