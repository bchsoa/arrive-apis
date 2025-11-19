import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CreateBrokerageTransactionRequest,
  UpdateBrokerageTransactionRequest,
  CreateBrokerageTransactionResponse,
  GetBrokerageTransactionsResponse,
  GetBrokerageTransactionResponse,
} from '@hsoa/hsoa-api-brokerage';
import { BrokerageTransactionEntity } from './entities/transaction.entity';
import {
  convertBrokerageTransactionEntity,
  convertBrokerageTransactionEntities,
} from './converters/brokerage-transaction.converter';

@Injectable()
export class TransactionsService {
  constructor(
    @InjectRepository(BrokerageTransactionEntity)
    private brokerageTransactionRepository: Repository<BrokerageTransactionEntity>,
  ) {}

  async create(
    request: CreateBrokerageTransactionRequest,
  ): Promise<CreateBrokerageTransactionResponse> {
    const transaction = new BrokerageTransactionEntity();
    transaction.createdBy = 'system'; // TODO: Replace with actual user context
    transaction.title = request.title;
    transaction.photo = request.photo;
    transaction.streetDirectionPrefix = request.streetDirectionPrefix;
    transaction.streetName = request.streetName;
    transaction.streetSuffix = request.streetSuffix;
    transaction.unitNumber = request.unitNumber;
    transaction.city = request.city;
    transaction.state = request.state;
    transaction.postalCode = request.postalCode;
    transaction.reviewDate = request.reviewDate;
    transaction.isUnderContract = request.isUnderContract ?? false;
    transaction.contractDate = request.contractDate;
    transaction.closedDate = request.closedDate;
    transaction.closedReason = request.closedReason;
    transaction.financingType = request.financingType;
    transaction.propertyType = request.propertyType;
    transaction.sourceSystem = request.sourceSystem;
    transaction.transactionType = request.transactionType;
    transaction.status = request.status;
    transaction.isActive = request.isActive ?? true;

    // Note: buyer/seller agent relationships would be set if IDs are provided
    // For now, we're keeping it simple without loading the agents

    await this.brokerageTransactionRepository.save(transaction);

    const response = new CreateBrokerageTransactionResponse();
    response.id = transaction.id;
    return response;
  }

  async findAll(): Promise<GetBrokerageTransactionsResponse> {
    const transactions: BrokerageTransactionEntity[] =
      await this.brokerageTransactionRepository.find({
        relations: [
          'buyerAgent',
          'sellerAgent',
          'transactionAgreements',
          'transactionDocuments',
        ],
      });
    const response = new GetBrokerageTransactionsResponse();
    response.transactions = convertBrokerageTransactionEntities(transactions);
    return response;
  }

  async findOne(id: string): Promise<GetBrokerageTransactionResponse> {
    const transaction = await this.brokerageTransactionRepository.findOne({
      where: { id },
      relations: [
        'buyerAgent',
        'sellerAgent',
        'transactionAgreements',
        'transactionDocuments',
      ],
    });

    if (!transaction) {
      throw new NotFoundException(
        `Brokerage transaction with ID ${id} not found`,
      );
    }

    const response = new GetBrokerageTransactionResponse();
    response.transaction = convertBrokerageTransactionEntity(transaction);
    return response;
  }

  async update(
    id: string,
    request: UpdateBrokerageTransactionRequest,
  ): Promise<void> {
    const transaction = await this.brokerageTransactionRepository.findOne({
      where: { id },
    });

    if (!transaction) {
      throw new NotFoundException(
        `Brokerage transaction with ID ${id} not found`,
      );
    }

    if (request.title !== undefined) transaction.title = request.title;
    if (request.photo !== undefined) transaction.photo = request.photo;
    if (request.streetDirectionPrefix !== undefined)
      transaction.streetDirectionPrefix = request.streetDirectionPrefix;
    if (request.streetName !== undefined)
      transaction.streetName = request.streetName;
    if (request.streetSuffix !== undefined)
      transaction.streetSuffix = request.streetSuffix;
    if (request.unitNumber !== undefined)
      transaction.unitNumber = request.unitNumber;
    if (request.city !== undefined) transaction.city = request.city;
    if (request.state !== undefined) transaction.state = request.state;
    if (request.postalCode !== undefined)
      transaction.postalCode = request.postalCode;
    if (request.reviewDate !== undefined)
      transaction.reviewDate = request.reviewDate;
    if (request.isUnderContract !== undefined)
      transaction.isUnderContract = request.isUnderContract;
    if (request.contractDate !== undefined)
      transaction.contractDate = request.contractDate;
    if (request.closedDate !== undefined)
      transaction.closedDate = request.closedDate;
    if (request.closedReason !== undefined)
      transaction.closedReason = request.closedReason;
    if (request.financingType !== undefined)
      transaction.financingType = request.financingType;
    if (request.propertyType !== undefined)
      transaction.propertyType = request.propertyType;
    if (request.sourceSystem !== undefined)
      transaction.sourceSystem = request.sourceSystem;
    if (request.transactionType !== undefined)
      transaction.transactionType = request.transactionType;
    if (request.status !== undefined) transaction.status = request.status;
    if (request.isActive !== undefined) transaction.isActive = request.isActive;

    await this.brokerageTransactionRepository.save(transaction);
  }

  async remove(id: string): Promise<void> {
    const transaction = await this.brokerageTransactionRepository.findOne({
      where: { id },
    });

    if (!transaction) {
      throw new NotFoundException(
        `Brokerage transaction with ID ${id} not found`,
      );
    }

    transaction.deleted = true;
    transaction.deletedAt = new Date();
    await this.brokerageTransactionRepository.save(transaction);
  }
}
