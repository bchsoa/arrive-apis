import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CreateDocumentStorageRequest,
  CreateDocumentStorageResponse,
  GetDocumentStoragesResponse,
  GetDocumentStorageResponse,
} from '@hsoa/hsoa-api-documents';
import { DocumentStorageEntity } from './entities/document-storage.entity';
import {
  convertDocumentStorageEntity,
  convertDocumentStorageEntities,
} from './converters/document-storage.converter';

@Injectable()
export class DocumentStorageService {
  constructor(
    @InjectRepository(DocumentStorageEntity)
    private documentStorageRepository: Repository<DocumentStorageEntity>,
  ) {}

  async create(
    request: CreateDocumentStorageRequest,
  ): Promise<CreateDocumentStorageResponse> {
    const documentStorage = new DocumentStorageEntity();
    documentStorage.documentId.id = request.documentId;
    documentStorage.fileName = request.fileName;
    documentStorage.fileSize = request.fileSize;
    documentStorage.fileType = request.fileType;
    documentStorage.storageProviderCode = request.storageProviderCode;
    documentStorage.fileUrl = request.storageProviderCode;
    documentStorage.checksum = request.storageProviderCode;
    documentStorage.versionNumber = request.versionNumber;
    if (request.enabled !== undefined)
      documentStorage.enabled = request.enabled;

    const saved = await this.documentStorageRepository.save(documentStorage);

    const response = new CreateDocumentStorageResponse();
    response.id = saved.id;
    return response;
  }

  async findAll(): Promise<GetDocumentStoragesResponse> {
    const documentStorages = await this.documentStorageRepository.find();
    const response = new GetDocumentStoragesResponse();
    response.documentStorages =
      convertDocumentStorageEntities(documentStorages);
    return response;
  }

  async findOne(id: string): Promise<GetDocumentStorageResponse> {
    const documentStorage = await this.documentStorageRepository.findOne({
      where: { id },
    });

    if (!documentStorage) {
      throw new NotFoundException(`Document storage with ID ${id} not found`);
    }

    const response = new GetDocumentStorageResponse();
    response.documentStorage = convertDocumentStorageEntity(documentStorage);
    return response;
  }

  async remove(id: string): Promise<void> {
    const documentStorage = await this.documentStorageRepository.findOne({
      where: { id },
    });

    if (!documentStorage) {
      throw new NotFoundException(`Document storage with ID ${id} not found`);
    }

    await this.documentStorageRepository.remove(documentStorage);
  }
}
