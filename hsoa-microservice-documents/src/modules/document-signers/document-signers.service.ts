import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CreateDocumentSignerRequest,
  UpdateDocumentSignerRequest,
  CreateDocumentSignerResponse,
  GetDocumentSignersResponse,
  GetDocumentSignerResponse,
} from '@hsoa/hsoa-api-documents';
import { DocumentSignerEntity } from './entities/document-signer.entity';
import {
  convertDocumentSignerEntity,
  convertDocumentSignerEntities,
} from './converters/document-signer.converter';

@Injectable()
export class DocumentSignersService {
  constructor(
    @InjectRepository(DocumentSignerEntity)
    private documentSignerRepository: Repository<DocumentSignerEntity>,
  ) {}

  async create(
    request: CreateDocumentSignerRequest,
  ): Promise<CreateDocumentSignerResponse> {
    const documentSigner = Object.assign(new DocumentSignerEntity(), {
      ...request,
      isSigned: false,
      createdBy: request.createdBy || 'system',
    });

    const saved = await this.documentSignerRepository.save(documentSigner);

    const response = new CreateDocumentSignerResponse();
    response.id = saved.id;
    return response;
  }

  async findAll(): Promise<GetDocumentSignersResponse> {
    const documentSigners = await this.documentSignerRepository.find();
    const response = new GetDocumentSignersResponse();
    response.documentSigners = convertDocumentSignerEntities(documentSigners);
    return response;
  }

  async findOne(id: string): Promise<GetDocumentSignerResponse> {
    const documentSigner = await this.documentSignerRepository.findOne({
      where: { id },
    });

    if (!documentSigner) {
      throw new NotFoundException(`Document signer with ID ${id} not found`);
    }

    const response = new GetDocumentSignerResponse();
    response.documentSigner = convertDocumentSignerEntity(documentSigner);
    return response;
  }

  async update(
    id: string,
    request: UpdateDocumentSignerRequest,
  ): Promise<void> {
    const documentSigner = await this.documentSignerRepository.findOne({
      where: { id },
    });

    if (!documentSigner) {
      throw new NotFoundException(`Document signer with ID ${id} not found`);
    }

    Object.assign(documentSigner, request);

    await this.documentSignerRepository.save(documentSigner);
  }

  async remove(id: string): Promise<void> {
    const documentSigner = await this.documentSignerRepository.findOne({
      where: { id },
    });

    if (!documentSigner) {
      throw new NotFoundException(`Document signer with ID ${id} not found`);
    }

    await this.documentSignerRepository.remove(documentSigner);
  }
}
