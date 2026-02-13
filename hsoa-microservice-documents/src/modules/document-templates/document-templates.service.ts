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
import { DocumentTemplateConverter } from './converters/document-template.converter';
import { BaseRepository } from '@hsoa/hsoa-library-commons';

@Injectable()
export class DocumentTemplatesService {
  private readonly templatesRepo: BaseRepository<DocumentTemplateEntity>;
  private readonly typesRepo: BaseRepository<DocumentTypeEntity>;

  constructor(
    @InjectRepository(DocumentTemplateEntity)
    documentTemplateRepository: Repository<DocumentTemplateEntity>,
    @InjectRepository(DocumentTypeEntity)
    documentTypeRepository: Repository<DocumentTypeEntity>,
    private readonly documentTemplateConverter: DocumentTemplateConverter,
  ) {
    this.templatesRepo = new BaseRepository(documentTemplateRepository);
    this.typesRepo = new BaseRepository(documentTypeRepository);
  }

  async create(
    request: CreateDocumentTemplateRequest,
  ): Promise<CreateDocumentTemplateResponse> {
    const documentTemplate = this.templatesRepo.create({
      ...request,
      documentTypeCode: DocumentTypeCode[request.documentTypeCode],
      createdBy: request.createdBy || 'system',
    });

    const saved = await this.templatesRepo.save(documentTemplate);

    return { id: saved.id };
  }

  async findAll(): Promise<GetDocumentTemplatesResponse> {
    const documentTemplates = await this.templatesRepo.find();
    return {
      documentTemplates:
        this.documentTemplateConverter.convertManyToModels(documentTemplates),
    };
  }

  async findOne(id: string): Promise<GetDocumentTemplateResponse> {
    const documentTemplate = await this.templatesRepo.findOne({
      where: { id },
    });

    if (!documentTemplate) {
      throw new NotFoundException(`Document template with ID ${id} not found`);
    }

    return {
      documentTemplate:
        this.documentTemplateConverter.convertToModel(documentTemplate),
    };
  }

  async findByDocumentTypeCode(
    documentTypeCode: string,
  ): Promise<GetDocumentTemplateResponse> {
    // First check if document type exists and is esign enabled
    const documentType = await this.typesRepo.findOne({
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
    const documentTemplate = await this.templatesRepo.findOne({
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

    return {
      documentTemplate:
        this.documentTemplateConverter.convertToModel(documentTemplate),
    };
  }

  async remove(id: string): Promise<void> {
    // Soft delete: set deleted=true and deletedAt timestamp
    // update() will silently succeed if template doesn't exist (affected: 0)
    await this.templatesRepo.update(id, {
      deleted: true,
      deletedAt: new Date(),
    });
  }
}
