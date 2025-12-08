import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CreateDocumentTypeRequest,
  UpdateDocumentTypeRequest,
  CreateDocumentTypeResponse,
  GetDocumentTypesResponse,
  GetDocumentTypeResponse,
} from '@hsoa/hsoa-api-documents';
import { DocumentTypeEntity } from './entities/document-type.entity';
import {
  convertDocumentTypeEntity,
  convertDocumentTypeEntities,
} from './converters/document-type.converter';

@Injectable()
export class DocumentTypesService {
  constructor(
    @InjectRepository(DocumentTypeEntity)
    private documentTypeRepository: Repository<DocumentTypeEntity>,
  ) {}

  async create(
    request: CreateDocumentTypeRequest,
  ): Promise<CreateDocumentTypeResponse> {
    const documentType = this.documentTypeRepository.create({
      ...request,
      createdBy: request.createdBy || 'system',
    });

    const saved = await this.documentTypeRepository.save(documentType);

    const response = new CreateDocumentTypeResponse();
    response.id = saved.id;
    return response;
  }

  async findAll(): Promise<GetDocumentTypesResponse> {
    const documentTypes = await this.documentTypeRepository.find();
    const response = new GetDocumentTypesResponse();
    response.documentTypes = convertDocumentTypeEntities(documentTypes);
    return response;
  }

  async findOne(id: string): Promise<GetDocumentTypeResponse> {
    const documentType = await this.documentTypeRepository.findOne({
      where: { id },
    });

    if (!documentType) {
      throw new NotFoundException(`Document type with ID ${id} not found`);
    }

    const response = new GetDocumentTypeResponse();
    response.documentType = convertDocumentTypeEntity(documentType);
    return response;
  }

  async findByDocumentTypeCode(
    documentTypeCode: string,
  ): Promise<GetDocumentTypeResponse> {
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

    const response = new GetDocumentTypeResponse();
    response.documentType = convertDocumentTypeEntity(documentType);
    return response;
  }

  async update(id: string, request: UpdateDocumentTypeRequest): Promise<void> {
    const documentType = await this.documentTypeRepository.findOne({
      where: { id },
    });

    if (!documentType) {
      throw new NotFoundException(`Document type with ID ${id} not found`);
    }

    Object.assign(documentType, request);

    await this.documentTypeRepository.save(documentType);
  }

  async remove(id: string): Promise<void> {
    const documentType = await this.documentTypeRepository.findOne({
      where: { id },
    });

    if (!documentType) {
      throw new NotFoundException(`Document type with ID ${id} not found`);
    }

    await this.documentTypeRepository.remove(documentType);
  }
}
