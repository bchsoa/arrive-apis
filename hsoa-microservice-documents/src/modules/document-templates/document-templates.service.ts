import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CreateDocumentTemplateRequest,
  CreateDocumentTemplateResponse,
  DocumentTypeCode,
  GetDocumentTemplatesResponse,
  GetDocumentTemplateResponse,
} from '@hsoa/hsoa-api-documents';
import { DocumentTemplateEntity } from './entities/document-template.entity';
import {
  convertDocumentTemplateEntity,
  convertDocumentTemplateEntities,
} from './converters/document-template.converter';

@Injectable()
export class DocumentTemplatesService {
  constructor(
    @InjectRepository(DocumentTemplateEntity)
    private documentTemplateRepository: Repository<DocumentTemplateEntity>,
  ) {}

  async create(
    request: CreateDocumentTemplateRequest,
  ): Promise<CreateDocumentTemplateResponse> {
    const documentTemplate = Object.assign(new DocumentTemplateEntity(), {
      ...request,
      documentTypeCode: DocumentTypeCode[request.documentTypeCode],
      createdBy: request.createdBy || 'system',
    });

    const saved = await this.documentTemplateRepository.save(documentTemplate);

    const response = new CreateDocumentTemplateResponse();
    response.id = saved.id;
    return { ...response };
  }

  async findAll(): Promise<GetDocumentTemplatesResponse> {
    const documentTemplates = await this.documentTemplateRepository.find();
    const response = new GetDocumentTemplatesResponse();
    response.documentTemplates =
      convertDocumentTemplateEntities(documentTemplates);
    return { ...response };
  }

  async findOne(id: string): Promise<GetDocumentTemplateResponse> {
    const documentTemplate = await this.documentTemplateRepository.findOne({
      where: { id },
    });

    if (!documentTemplate) {
      throw new NotFoundException(`Document template with ID ${id} not found`);
    }

    const response = new GetDocumentTemplateResponse();
    response.documentTemplate = convertDocumentTemplateEntity(documentTemplate);
    return { ...response };
  }

  async remove(id: string): Promise<void> {
    const documentTemplate = await this.documentTemplateRepository.findOne({
      where: { id },
    });

    if (!documentTemplate) {
      throw new NotFoundException(`Document template with ID ${id} not found`);
    }

    await this.documentTemplateRepository.remove(documentTemplate);
  }
}
