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
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
} from '@nestjs/swagger';
import {
  CreateDocumentStorageRequest,
  CreateDocumentStorageResponse,
  GetDocumentStoragesResponse,
  GetDocumentStorageResponse,
  UpdateDocumentStorageRequest,
  DocumentStorageOperations,
} from '@hsoa/hsoa-api-documents';
import { LocationHeaderInterceptor } from '@hsoa/hsoa-library-commons';
import { DocumentStorageService } from './document-storage.service';

@ApiTags('Document Storage')
@Controller('/api/v1/documents/storage')
export class DocumentStorageController implements DocumentStorageOperations {
  constructor(
    private readonly documentStorageService: DocumentStorageService,
  ) {}

  @Post()
  @HttpCode(201)
  @UseInterceptors(new LocationHeaderInterceptor('/api/v1/documents/storage'))
  @ApiOperation({ summary: 'Create new document storage record' })
  @ApiBody({ type: CreateDocumentStorageRequest })
  @ApiResponse({
    status: 201,
    description: 'Document storage created',
    type: CreateDocumentStorageResponse,
  })
  async create(
    @Body() request: CreateDocumentStorageRequest,
  ): Promise<CreateDocumentStorageResponse> {
    const result = await this.documentStorageService.create({ ...request });
    return { ...result };
  }

  @Get()
  @ApiOperation({ summary: 'Get all document storage records' })
  @ApiResponse({
    status: 200,
    description: 'List of document storage records',
    type: GetDocumentStoragesResponse,
  })
  async findAll(): Promise<GetDocumentStoragesResponse> {
    const result = await this.documentStorageService.findAll();
    return { ...result };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get document storage record by ID' })
  @ApiParam({ name: 'id', description: 'Document storage ID' })
  @ApiResponse({
    status: 200,
    description: 'Document storage details',
    type: GetDocumentStorageResponse,
  })
  @ApiResponse({ status: 404, description: 'Document storage not found' })
  async findOne(@Param('id') id: string): Promise<GetDocumentStorageResponse> {
    const result = await this.documentStorageService.findOne(id);
    return { ...result };
  }

  @Patch(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Update document storage record' })
  @ApiParam({ name: 'id', description: 'Document storage ID' })
  @ApiBody({ type: UpdateDocumentStorageRequest })
  @ApiResponse({ status: 204, description: 'Document storage updated' })
  @ApiResponse({ status: 404, description: 'Document storage not found' })
  async update(
    @Param('id') id: string,
    @Body() request: UpdateDocumentStorageRequest,
  ): Promise<void> {
    return this.documentStorageService.update(id, { ...request });
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete document storage record' })
  @ApiParam({ name: 'id', description: 'Document storage ID' })
  @ApiResponse({ status: 204, description: 'Document storage deleted' })
  @ApiResponse({ status: 404, description: 'Document storage not found' })
  async remove(@Param('id') id: string): Promise<void> {
    return this.documentStorageService.remove(id);
  }
}
