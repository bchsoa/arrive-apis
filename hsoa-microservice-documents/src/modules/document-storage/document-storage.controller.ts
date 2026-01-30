import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Delete,
  HttpCode,
  UseInterceptors,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import {
  CreateDocumentStorageRequest,
  CreateDocumentStorageResponse,
  GetDocumentStoragesResponse,
  GetDocumentStorageResponse,
  DocumentStorageOperations,
  GenerateCustomSignedUrlDocumentStorageRequest,
  GenerateCustomSignedUrlDocumentStorageResponse,
  GenerateProviderSignedUrlForTokenDocumentStorageRequest,
  GenerateProviderSignedUrlForTokenDocumentStorageResponse,
} from '@hsoa/hsoa-api-documents';
import { LocationHeaderInterceptor } from '@hsoa/hsoa-library-commons';
import { DocumentStorageService } from './document-storage.service';

@ApiTags('Document Storage')
@Controller('/api/v1/document-storage')
export class DocumentStorageController implements DocumentStorageOperations {
  constructor(
    private readonly documentStorageService: DocumentStorageService,
  ) {}

  @Post()
  @HttpCode(201)
  @UseInterceptors(new LocationHeaderInterceptor('/api/v1/document-storage'))
  @ApiOperation({ summary: 'Create new document storage record' })
  @ApiResponse({
    status: 201,
    description: 'Document storage created',
  })
  async create(
    @Body() request: CreateDocumentStorageRequest,
  ): Promise<CreateDocumentStorageResponse> {
    return await this.documentStorageService.create({ ...request });
  }

  @Get()
  @ApiOperation({ summary: 'Get all document storage records' })
  @ApiResponse({
    status: 200,
    description: 'List of document storage records',
  })
  async findAll(): Promise<GetDocumentStoragesResponse> {
    return await this.documentStorageService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get document storage record by ID' })
  @ApiParam({ name: 'id', description: 'Document storage ID' })
  @ApiResponse({
    status: 200,
    description: 'Document storage details',
  })
  @ApiResponse({ status: 404, description: 'Document storage not found' })
  async findOne(@Param('id') id: string): Promise<GetDocumentStorageResponse> {
    return await this.documentStorageService.findOne(id);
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

  @Post('generate-custom-signed-url')
  @HttpCode(201)
  @ApiOperation({ summary: 'Create a custom signed url for a document' })
  @ApiResponse({
    status: 201,
    description: 'Generated a signed url',
  })
  async generateCustomSignedUrl(
    @Body() data: GenerateCustomSignedUrlDocumentStorageRequest,
  ): Promise<GenerateCustomSignedUrlDocumentStorageResponse> {
    return {
      signedUrl:
        await this.documentStorageService.getCustomSignedUrlForDocument(
          data.documentId,
          data.expiresIn,
        ),
    };
  }

  @Post('generate-provider-signed-url-for-token')
  @HttpCode(201)
  @ApiOperation({ summary: 'Create a provider signed url for a document' })
  @ApiResponse({
    status: 201,
    description: 'Generated a signed url',
  })
  async generateProviderSignedUrlForToken(
    @Body() data: GenerateProviderSignedUrlForTokenDocumentStorageRequest,
  ): Promise<GenerateProviderSignedUrlForTokenDocumentStorageResponse> {
    return {
      signedUrl:
        await this.documentStorageService.getProviderSignedUrlForDocumentToken(
          data.token,
        ),
    };
  }
}
