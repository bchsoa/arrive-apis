import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CreateDocumentSignerRequest,
  CreateDocumentSignerResponse,
  GetDocumentSignersResponse,
  GetDocumentSignerResponse,
  EnvelopeSummary,
} from '@hsoa/hsoa-api-documents';
import { DocumentEntity } from '../documents/entities/document.entity';
import { EsignDocumentEntity } from '../esign-documents/entities/esign-document.entity';
import { DocumentSignerEntity } from './entities/document-signer.entity';
import { DocumentSignerConverter } from './converters/document-signer.converter';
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
    private readonly documentSignerConverter: DocumentSignerConverter,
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
    const documentSigners = await this.signersRepo.find({
      relations: ['documents'],
    });
    return {
      documentSigners:
        this.documentSignerConverter.convertManyToModels(documentSigners),
    };
  }

  async findOne(id: string): Promise<GetDocumentSignerResponse> {
    const documentSigner = await this.signersRepo.findOne({
      where: { id },
      relations: ['document'],
    });

    if (!documentSigner) {
      throw new NotFoundException(`Document signer with ID ${id} not found`);
    }

    return {
      documentSigner:
        this.documentSignerConverter.convertToModel(documentSigner),
    };
  }

  async findByPartyId(partyId: string): Promise<GetDocumentSignersResponse> {
    const documentSigners = await this.signersRepo.find({
      where: { partyId },
      relations: ['document'],
    });
    return {
      documentSigners:
        this.documentSignerConverter.convertManyToModels(documentSigners),
    };
  }

  async remove(id: string): Promise<void> {
    // Soft delete: set deleted=true and deletedAt timestamp
    // update() will silently succeed if signer doesn't exist (affected: 0)
    await this.signersRepo.update(id, {
      deleted: true,
      deletedAt: new Date(),
    });
  }

  async recipientCompleted(
    esignDocument: EsignDocumentEntity,
    envelopeSummary: EnvelopeSummary,
  ): Promise<void> {
    // Get the documentId from the esignDocument
    // Note: We need to ensure the document relation is loaded or we have access to documentId
    const documentId = esignDocument.document?.id;

    if (!documentId) {
      throw new Error('EsignDocument must have a document relation loaded');
    }

    // Get all completed signers from the envelope summary
    const completedSigners =
      envelopeSummary.recipients?.signers?.filter(
        (signer) => signer.status === 'completed',
      ) || [];

    // Update each completed signer's DocumentSignerEntity
    for (const signer of completedSigners) {
      // Find the DocumentSignerEntity by documentId and signerEmail
      const documentSigner = await this.signersRepo.findOne({
        where: {
          document: { id: documentId },
          signerEmail: signer.email,
        },
      });

      if (documentSigner) {
        // Update isSigned and signedAt
        await this.signersRepo.update(documentSigner.id, {
          isSigned: true,
          signedAt: new Date(),
        });
      }
    }
  }
}
