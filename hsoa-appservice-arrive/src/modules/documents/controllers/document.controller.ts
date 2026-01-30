import {
  Controller,
  Get,
  HttpRedirectResponse,
  HttpStatus,
  Param,
  Redirect,
} from '@nestjs/common';
import {
  ApiOperation,
  ApiTags,
  ApiTemporaryRedirectResponse,
} from '@nestjs/swagger';
import { DocumentService } from '../services/document.service';

@ApiTags('Documents')
@Controller('documents')
export class DocumentController {
  constructor(private readonly documentService: DocumentService) {}

  @Get('/:token')
  @ApiOperation({
    summary:
      'Redirect to a presigned storage provider url for document in token payload',
  })
  @ApiTemporaryRedirectResponse({
    description: 'Redirected to storage provider url',
  })
  @Redirect()
  async getDocumentByToken(
    @Param('token') token: string,
  ): Promise<HttpRedirectResponse> {
    return {
      url: (await this.documentService.getProviderSignedUrlForToken(token))
        .signedUrl,
      statusCode: HttpStatus.TEMPORARY_REDIRECT,
    };
  }
}
