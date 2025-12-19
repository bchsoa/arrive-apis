import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CreateDocumentSignerRequest,
  CreateDocumentSignerResponse,
  GetDocumentSignersResponse,
  GetDocumentSignerResponse,
} from '@hsoa/hsoa-api-documents';
import { DocumentEntity } from '../documents/entities/document.entity';
import { DocumentSignerEntity } from './entities/document-signer.entity';
import {
  convertDocumentSignerEntity,
  convertDocumentSignerEntities,
} from './converters/document-signer.converter';
import { BaseRepository } from '@hsoa/hsoa-library-commons';

@Injectable()
export class DocumentSignersService {
  private readonly signersRepo: BaseRepository<DocumentSignerEntity>;
  private readonly documentsRepo: BaseRepository<DocumentEntity>;

  constructor(
    @InjectRepository(DocumentSignerEntity)
    documentSignerRepository: Repository<DocumentSignerEntity>,
    @InjectRepository(DocumentEntity)
    documentsRepository: Repository<DocumentEntity>,
  ) {
    this.signersRepo = new BaseRepository(documentSignerRepository);
    this.documentsRepo = new BaseRepository(documentsRepository);
  }

  async create(
    request: CreateDocumentSignerRequest,
  ): Promise<CreateDocumentSignerResponse> {
    const { documentId } = request;

    const document = await this.documentsRepo.findOne({
      where: { id: documentId },
    });

    if (!document) {
      throw new NotFoundException(`Document with id ${documentId} not found`);
    }

    const documentSigner = this.signersRepo.create({
      ...request,
      document: document,
      isSigned: false,
      createdBy: request.createdBy || 'system',
    });

    const saved = await this.signersRepo.save(documentSigner);

    return { id: saved.id };
  }

  async findAll(): Promise<GetDocumentSignersResponse> {
    const documentSigners = await this.signersRepo.find();
    return {
      documentSigners: convertDocumentSignerEntities(documentSigners),
    };
  }

  async findOne(id: string): Promise<GetDocumentSignerResponse> {
    const documentSigner = await this.signersRepo.findOne({
      where: { id },
    });

    if (!documentSigner) {
      throw new NotFoundException(`Document signer with ID ${id} not found`);
    }

    return { documentSigner: convertDocumentSignerEntity(documentSigner) };
  }

  async remove(id: string): Promise<void> {
    // Soft delete: set deleted=true and deletedAt timestamp
    // update() will silently succeed if signer doesn't exist (affected: 0)
    await this.signersRepo.update(id, {
      deleted: true,
      deletedAt: new Date(),
    });
  }
}
