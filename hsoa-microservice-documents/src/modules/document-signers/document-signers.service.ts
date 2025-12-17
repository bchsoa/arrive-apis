import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CreateDocumentSignerRequest,
  CreateDocumentSignerResponse,
  GetDocumentSignersResponse,
  GetDocumentSignerResponse,
} from '@hsoa/hsoa-api-documents';
import { DocumentSignerEntity } from './entities/document-signer.entity';
import {
  convertDocumentSignerEntity,
  convertDocumentSignerEntities,
} from './converters/document-signer.converter';
import { BaseRepository } from '@hsoa/hsoa-library-commons';

@Injectable()
export class DocumentSignersService {
  private readonly signersRepo: BaseRepository<DocumentSignerEntity>;

  constructor(
    @InjectRepository(DocumentSignerEntity)
    documentSignerRepository: Repository<DocumentSignerEntity>,
  ) {
    this.signersRepo = new BaseRepository(documentSignerRepository);
  }

  async create(
    request: CreateDocumentSignerRequest,
  ): Promise<CreateDocumentSignerResponse> {
    const documentSigner = this.signersRepo.create({
      ...request,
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
