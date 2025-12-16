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
import {
  convertEsignDocumentEntity,
  convertEsignDocumentEntities,
} from './converters/esign-document.converter';
import { DocumentEntity } from '../documents/entities/document.entity';

@Injectable()
export class EsignDocumentsService {
  constructor(
    @InjectRepository(EsignDocumentEntity)
    private esignDocumentRepository: Repository<EsignDocumentEntity>,
    @InjectRepository(DocumentEntity)
    private documentRepository: Repository<DocumentEntity>,
  ) {}

  async create(
    request: CreateEsignDocumentRequest,
  ): Promise<CreateEsignDocumentResponse> {
    const document = await this.documentRepository.findOne({
      where: { id: request.documentId },
    });

    if (!document) {
      throw new NotFoundException(
        `Document with ID ${request.documentId} not found`,
      );
    }

    const esignDocument = this.esignDocumentRepository.create({
      ...request,
      document: document,
      createdBy: request.createdBy || 'system',
    });

    const saved = await this.esignDocumentRepository.save(esignDocument);

    const response = new CreateEsignDocumentResponse();
    response.id = saved.id;
    return response;
  }

  async findAll(): Promise<GetEsignDocumentsResponse> {
    const esignDocuments = await this.esignDocumentRepository.find();
    const response = new GetEsignDocumentsResponse();
    response.esignDocuments = convertEsignDocumentEntities(esignDocuments);
    return response;
  }

  async findOne(id: string): Promise<GetEsignDocumentResponse> {
    const esignDocument = await this.esignDocumentRepository.findOne({
      where: { id },
    });

    if (!esignDocument) {
      throw new NotFoundException(`ESign document with ID ${id} not found`);
    }

    const response = new GetEsignDocumentResponse();
    response.esignDocument = convertEsignDocumentEntity(esignDocument);
    return response;
  }

  async update(id: string, request: UpdateEsignDocumentRequest): Promise<void> {
    const esignDocument = await this.esignDocumentRepository.findOne({
      where: { id },
    });

    if (!esignDocument) {
      throw new NotFoundException(`ESign document with ID ${id} not found`);
    }

    Object.assign(esignDocument, { ...request });

    await this.esignDocumentRepository.save(esignDocument);
  }

  async remove(id: string): Promise<void> {
    const esignDocument = await this.esignDocumentRepository.findOne({
      where: { id },
    });

    if (!esignDocument) {
      throw new NotFoundException(`ESign document with ID ${id} not found`);
    }

    esignDocument.deleted = true;
    esignDocument.deletedAt = new Date();
    await this.esignDocumentRepository.save(esignDocument);
  }
}
