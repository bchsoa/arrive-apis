import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CreateEsignDocumentRequest,
  UpdateEsignDocumentRequest,
  CreateEsignDocumentResponse,
  GetEsignDocumentsResponse,
  GetEsignDocumentResponse,
} from '@hsoa/hsoa-api-documents';
import { EsignDocumentEntity } from './entities/esign-document.entity';
import { EsignDocumentConverter } from './converters/esign-document.converter';
import { DocumentEntity } from '../documents/entities/document.entity';
import { BaseRepository } from '@hsoa/hsoa-library-commons';

@Injectable()
export class EsignDocumentsService {
  private readonly esignRepo: BaseRepository<EsignDocumentEntity>;
  private readonly documentsRepo: BaseRepository<DocumentEntity>;

  constructor(
    @InjectRepository(EsignDocumentEntity)
    esignDocumentRepository: Repository<EsignDocumentEntity>,
    @InjectRepository(DocumentEntity)
    documentRepository: Repository<DocumentEntity>,
    private readonly esignDocumentConverter: EsignDocumentConverter,
  ) {
    this.esignRepo = new BaseRepository(esignDocumentRepository);
    this.documentsRepo = new BaseRepository(documentRepository);
  }

  async create(
    request: CreateEsignDocumentRequest,
  ): Promise<CreateEsignDocumentResponse> {
    const document = await this.documentsRepo.findOne({
      where: { id: request.documentId },
    });

    if (!document) {
      throw new NotFoundException(
        `Document with ID ${request.documentId} not found`,
      );
    }

    const esignDocument = this.esignRepo.create({
      ...request,
      document: document,
      createdBy: request.createdBy || 'system',
    });

    const saved = await this.esignRepo.save(esignDocument);

    return { id: saved.id };
  }

  async findAll(): Promise<GetEsignDocumentsResponse> {
    const esignDocuments = await this.esignRepo.find();
    return {
      esignDocuments:
        this.esignDocumentConverter.convertManyToModels(esignDocuments),
    };
  }

  async findOne(id: string): Promise<GetEsignDocumentResponse> {
    const esignDocument = await this.esignRepo.findOne({
      where: { id },
    });

    if (!esignDocument) {
      throw new NotFoundException(`ESign document with ID ${id} not found`);
    }

    return {
      esignDocument: this.esignDocumentConverter.convertToModel(esignDocument),
    };
  }

  async update(id: string, request: UpdateEsignDocumentRequest): Promise<void> {
    const esignDocument = await this.esignRepo.findOne({
      where: { id },
    });

    if (!esignDocument) {
      throw new NotFoundException(`ESign document with ID ${id} not found`);
    }

    Object.assign(esignDocument, { ...request });

    await this.esignRepo.save(esignDocument);
  }

  async remove(id: string): Promise<void> {
    // Soft delete: set deleted=true and deletedAt timestamp
    // update() will silently succeed if esign document doesn't exist (affected: 0)
    await this.esignRepo.update(id, {
      deleted: true,
      deletedAt: new Date(),
    });
  }
}
