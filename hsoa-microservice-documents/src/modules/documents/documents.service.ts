import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CreateDocumentRequest,
  UpdateDocumentRequest,
  CreateDocumentResponse,
  GetDocumentsResponse,
  GetDocumentResponse,
} from '@hsoa/hsoa-api-documents';
import { DocumentEntity } from './entities/document.entity';
import {
  convertDocumentEntity,
  convertDocumentEntities,
} from './converters/document.converter';

@Injectable()
export class DocumentsService {
  constructor(
    @InjectRepository(DocumentEntity)
    private documentRepository: Repository<DocumentEntity>,
  ) {}

  async create(
    request: CreateDocumentRequest,
  ): Promise<CreateDocumentResponse> {
    const document = this.documentRepository.create({
      ...request,
      versionNumber: request.versionNumber ?? 1,
      hidden: request.hidden ?? false,
      createdBy: request.createdBy || 'system',
    });

    const saved = await this.documentRepository.save(document);

    const response = new CreateDocumentResponse();
    response.id = saved.id;
    return response;
  }

  async findAll(): Promise<GetDocumentsResponse> {
    const documents = await this.documentRepository.find();
    const response = new GetDocumentsResponse();
    response.documents = convertDocumentEntities(documents);
    return response;
  }

  async findOne(id: string): Promise<GetDocumentResponse> {
    console.log('in service find one');
    const document = await this.documentRepository.findOne({
      where: { id },
    });

    if (!document) {
      throw new NotFoundException(`Document with ID ${id} not found`);
    }

    const response = new GetDocumentResponse();
    response.document = convertDocumentEntity(document);
    return response;
  }

  async update(id: string, request: UpdateDocumentRequest): Promise<void> {
    const document = await this.documentRepository.findOne({
      where: { id },
    });

    if (!document) {
      throw new NotFoundException(`Document with ID ${id} not found`);
    }

    await this.documentRepository.save({
      ...document,
      ...request,
    });
  }

  async remove(id: string): Promise<void> {
    const document = await this.documentRepository.findOne({
      where: { id },
    });

    if (!document) {
      throw new NotFoundException(`Document with ID ${id} not found`);
    }

    await this.documentRepository.remove(document);
  }
}
