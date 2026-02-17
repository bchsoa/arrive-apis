import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CreateBrokerageTransactionDocumentRequest,
  UpdateBrokerageTransactionDocumentRequest,
  CreateBrokerageTransactionDocumentResponse,
  GetBrokerageTransactionDocumentsResponse,
  GetBrokerageTransactionDocumentResponse,
} from '@hsoa/hsoa-api-brokerage';
import { BrokerageTransactionDocumentEntity } from './entities/transaction-document.entity';
import { BrokerageTransactionDocumentConverter } from './converters/brokerage-transaction-document.converter';
import { BrokerageTransactionEntity } from '../transactions/entities/transaction.entity';

@Injectable()
export class TransactionDocumentsService {
  constructor(
    @InjectRepository(BrokerageTransactionDocumentEntity)
    private transactionDocumentRepository: Repository<BrokerageTransactionDocumentEntity>,
    private readonly documentConverter: BrokerageTransactionDocumentConverter,
  ) {}

  async create(
    request: CreateBrokerageTransactionDocumentRequest,
  ): Promise<CreateBrokerageTransactionDocumentResponse> {
    const transactionDocument = new BrokerageTransactionDocumentEntity();
    transactionDocument.createdBy = 'system';
    transactionDocument.documentId = request.documentId;
    transactionDocument.documentName = request.documentName;
    transactionDocument.documentTypeId = request.documentTypeId;

    const transaction = new BrokerageTransactionEntity();
    transaction.id = request.transactionId;
    transactionDocument.transaction = transaction;

    await this.transactionDocumentRepository.save(transactionDocument);

    const response = new CreateBrokerageTransactionDocumentResponse();
    response.id = transactionDocument.id;
    return response;
  }

  async findAll(): Promise<GetBrokerageTransactionDocumentsResponse> {
    const documents: BrokerageTransactionDocumentEntity[] =
      await this.transactionDocumentRepository.find({
        relations: ['transaction'],
      });
    const response = new GetBrokerageTransactionDocumentsResponse();
    response.documents = this.documentConverter.convertManyToModels(documents);
    return response;
  }

  async findByTransactionId(
    transactionId: string,
  ): Promise<GetBrokerageTransactionDocumentsResponse> {
    const documents: BrokerageTransactionDocumentEntity[] =
      await this.transactionDocumentRepository.find({
        where: { transaction: { id: transactionId } },
        relations: ['transaction'],
      });

    const response = new GetBrokerageTransactionDocumentsResponse();
    response.documents = this.documentConverter.convertManyToModels(documents);
    return response;
  }

  async findOne(id: string): Promise<GetBrokerageTransactionDocumentResponse> {
    const document = await this.transactionDocumentRepository.findOne({
      where: { id },
      relations: ['transaction'],
    });

    if (!document) {
      throw new NotFoundException(
        `Transaction document with ID ${id} not found`,
      );
    }

    const response = new GetBrokerageTransactionDocumentResponse();
    response.document = this.documentConverter.convertToModel(document);
    return response;
  }

  async update(
    id: string,
    request: UpdateBrokerageTransactionDocumentRequest,
  ): Promise<void> {
    const document = await this.transactionDocumentRepository.findOne({
      where: { id },
    });

    if (!document) {
      throw new NotFoundException(
        `Transaction document with ID ${id} not found`,
      );
    }

    if (request.documentName !== undefined)
      document.documentName = request.documentName;
    if (request.documentTypeId !== undefined)
      document.documentTypeId = request.documentTypeId;

    await this.transactionDocumentRepository.save(document);
  }

  async remove(id: string): Promise<void> {
    await this.transactionDocumentRepository.update(id, {
      deleted: true,
      deletedAt: new Date(),
    });
  }
}
