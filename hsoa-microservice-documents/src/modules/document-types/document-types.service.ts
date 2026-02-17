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
import { DocumentTypeConverter } from './converters/document-type.converter';
import { BaseRepository } from '@hsoa/hsoa-library-commons';

@Injectable()
export class DocumentTypesService {
  private readonly typesRepo: BaseRepository<DocumentTypeEntity>;

  constructor(
    @InjectRepository(DocumentTypeEntity)
    documentTypeRepository: Repository<DocumentTypeEntity>,
    private readonly documentTypeConverter: DocumentTypeConverter,
  ) {
    this.typesRepo = new BaseRepository(documentTypeRepository);
  }

  async create(
    request: CreateDocumentTypeRequest,
  ): Promise<CreateDocumentTypeResponse> {
    const documentType = this.typesRepo.create({
      ...request,
      createdBy: request.createdBy || 'system',
    });

    const saved = await this.typesRepo.save(documentType);

    return { id: saved.id };
  }

  async findAll(): Promise<GetDocumentTypesResponse> {
    const documentTypes = await this.typesRepo.find();
    return {
      documentTypes:
        this.documentTypeConverter.convertManyToModels(documentTypes),
    };
  }

  async findOne(id: string): Promise<GetDocumentTypeResponse> {
    const documentType = await this.typesRepo.findOne({
      where: { id },
    });

    if (!documentType) {
      throw new NotFoundException(`Document type with ID ${id} not found`);
    }

    return {
      documentType: this.documentTypeConverter.convertToModel(documentType),
    };
  }

  async findByDocumentTypeCode(
    documentTypeCode: string,
  ): Promise<GetDocumentTypeResponse> {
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

    return {
      documentType: this.documentTypeConverter.convertToModel(documentType),
    };
  }

  async update(id: string, request: UpdateDocumentTypeRequest): Promise<void> {
    const documentType = await this.typesRepo.findOne({
      where: { id },
    });

    if (!documentType) {
      throw new NotFoundException(`Document type with ID ${id} not found`);
    }

    Object.assign(documentType, request);

    await this.typesRepo.save(documentType);
  }

  async remove(id: string): Promise<void> {
    // Soft delete: set deleted=true and deletedAt timestamp
    // update() will silently succeed if type doesn't exist (affected: 0)
    await this.typesRepo.update(id, {
      deleted: true,
      deletedAt: new Date(),
    });
  }
}
