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
import { DocumentTypeEntity } from '../document-types/entities/document-type.entity';
import {
  convertDocumentTemplateEntity,
  convertDocumentTemplateEntities,
} from './converters/document-template.converter';

@Injectable()
export class DocumentTemplatesService {
  constructor(
    @InjectRepository(DocumentTemplateEntity)
    private documentTemplateRepository: Repository<DocumentTemplateEntity>,
    @InjectRepository(DocumentTypeEntity)
    private documentTypeRepository: Repository<DocumentTypeEntity>,
  ) {}

  async create(
    request: CreateDocumentTemplateRequest,
  ): Promise<CreateDocumentTemplateResponse> {
    const documentTemplate = this.documentTemplateRepository.create({
      ...request,
      documentTypeCode: DocumentTypeCode[request.documentTypeCode],
      createdBy: request.createdBy || 'system',
    });

    const saved = await this.documentTemplateRepository.save(documentTemplate);

    const response = new CreateDocumentTemplateResponse();
    response.id = saved.id;
    return response;
  }

  async findAll(): Promise<GetDocumentTemplatesResponse> {
    const documentTemplates = await this.documentTemplateRepository.find();
    const response = new GetDocumentTemplatesResponse();
    response.documentTemplates =
      convertDocumentTemplateEntities(documentTemplates);
    return response;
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
    return response;
  }

  async findByDocumentTypeCode(
    documentTypeCode: string,
  ): Promise<GetDocumentTemplateResponse> {
    // First check if document type exists and is esign enabled
    const documentType = await this.documentTypeRepository.findOne({
      where: {
        documentTypeCode,
        eSignEnabled: true,
        enabled: true,
      },
    });

    if (!documentType) {
      throw new NotFoundException(
        `Document type ${documentTypeCode} not found or esign not enabled`,
      );
    }

    // Then find the template for this document type
    const documentTemplate = await this.documentTemplateRepository.findOne({
      where: {
        documentTypeCode: documentTypeCode as DocumentTypeCode,
        enabled: true,
      },
    });

    if (!documentTemplate) {
      throw new NotFoundException(
        `Enabled template for document type ${documentTypeCode} not found`,
      );
    }

    const response = new GetDocumentTemplateResponse();
    response.documentTemplate = convertDocumentTemplateEntity(documentTemplate);
    return response;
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
