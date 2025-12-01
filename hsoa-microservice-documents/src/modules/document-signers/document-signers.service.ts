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
    const documentSigner = new DocumentSignerEntity();
    documentSigner.documentId.id = request.documentId;
    documentSigner.partyId = request.partyId;
    documentSigner.signerName = request.signerName;
    documentSigner.signerEmail = request.signerEmail;
    documentSigner.signerPhone = request.signerPhone;
    documentSigner.signerRole = request.signerRole;
    documentSigner.signerOrder = request.signerOrder;
    if (request.isSigned !== undefined)
      documentSigner.isSigned = request.isSigned;
    if (request.signedAt !== undefined)
      documentSigner.signedAt = request.signedAt;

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

    if (request.signerEmail !== undefined)
      documentSigner.signerEmail = request.signerEmail;
    if (request.signerName !== undefined)
      documentSigner.signerName = request.signerName;
    if (request.signerPhone !== undefined)
      documentSigner.signerPhone = request.signerPhone;
    if (request.signerRole !== undefined)
      documentSigner.signerRole = request.signerRole;
    if (request.signerOrder !== undefined)
      documentSigner.signerOrder = request.signerOrder;
    if (request.isSigned !== undefined)
      documentSigner.isSigned = request.isSigned;
    if (request.signedAt !== undefined)
      documentSigner.signedAt = request.signedAt;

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
