import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import {
  CreateBrokerageTransactionRequest,
  UpdateBrokerageTransactionRequest,
  CreateBrokerageTransactionResponse,
  GetBrokerageTransactionsResponse,
  GetBrokerageTransactionResponse,
  PartyType,
  TransactionAgreementStatus,
  SourceSystem,
  TransactionType,
  TransactionStatus,
} from '@hsoa/hsoa-api-brokerage';
import { UserClient, CreateUserRequest } from '@hsoa/hsoa-api-auth';
import { BrokerageTransactionEntity } from './entities/transaction.entity';
import { BrokerageTransactionAgreementEntity } from './entities/transaction-agreement.entity';
import { PartyEntity } from '../parties/entities/party.entity';
import { AgentEntity } from '../agents/entities/agent.entity';
import {
  convertBrokerageTransactionEntity,
  convertBrokerageTransactionEntities,
} from './converters/brokerage-transaction.converter';

@Injectable()
export class TransactionsService {
  constructor(
    @InjectRepository(BrokerageTransactionEntity)
    private brokerageTransactionRepository: Repository<BrokerageTransactionEntity>,
    @InjectRepository(PartyEntity)
    private partyRepository: Repository<PartyEntity>,
    @InjectRepository(AgentEntity)
    private agentRepository: Repository<AgentEntity>,
    @InjectRepository(BrokerageTransactionAgreementEntity)
    private agreementRepository: Repository<BrokerageTransactionAgreementEntity>,
    private userClient: UserClient,
    private dataSource: DataSource,
  ) {}

  async create(
    request: CreateBrokerageTransactionRequest,
  ): Promise<CreateBrokerageTransactionResponse> {
    // Step 1: Find or create the buyer user
    let buyerUserId: string;
    try {
      // Try to find existing user by email
      const existingUser = await this.userClient.findByEmail(
        request.party.email,
      );
      buyerUserId = existingUser.user.id;
    } catch (error) {
      console.log(error); // remove this later
      // User doesn't exist, create new user in auth.users
      const createUserRequest = new CreateUserRequest();
      createUserRequest.provider = 'local';
      createUserRequest.username = request.party.email.split('@')[0]; // Simple username from email
      createUserRequest.password = 'TempPassword123!'; // TODO: Generate secure temporary password
      createUserRequest.firstName = request.party.firstName;
      createUserRequest.middleName = request.party.middleName;
      createUserRequest.lastName = request.party.lastName;
      createUserRequest.email = request.party.email;
      createUserRequest.phone = request.party.phone;
      createUserRequest.address = request.party.address;
      createUserRequest.sourceSystem = 'ARRIVE';
      createUserRequest.verified = false;
      createUserRequest.enabled = true;

      const createdUser = await this.userClient.create(createUserRequest);
      buyerUserId = createdUser.id;
    }

    // Step 2: Find an agent from the database (pick the first one for now)
    const agent = await this.agentRepository.findOne({
      where: {},
      order: { createdAt: 'ASC' },
    });

    if (!agent) {
      throw new NotFoundException('No agents available in the system');
    }

    // Step 3-6: Create transaction, parties, and agreement in a single transaction
    const transactionId = await this.dataSource.transaction(
      async (entityManager) => {
        // Step 3: Create the transaction with minimal information
        const transaction = new BrokerageTransactionEntity();
        transaction.createdBy = 'system'; // TODO: Replace with actual authenticated user
        transaction.state = request.state;
        transaction.sourceSystem = SourceSystem.ARRIVE;
        transaction.transactionType = TransactionType.SALE;
        transaction.status = TransactionStatus.PENDING;
        transaction.isActive = true;

        // Set the buyer agent relationship
        transaction.buyerAgent = agent;

        // Save transaction first to get the ID
        await entityManager.save(transaction);

        // Step 4: Create BUYER party
        const buyerParty = new PartyEntity();
        buyerParty.createdBy = 'system';
        buyerParty.userId = buyerUserId;
        buyerParty.partyType = PartyType.BUYER;
        buyerParty.verified = request.party.verified ?? true;
        buyerParty.enabled = request.party.enabled ?? true;
        buyerParty.transaction = transaction;

        await entityManager.save(buyerParty);

        // Step 5: Create BUYER_AGENT party
        const agentParty = new PartyEntity();
        agentParty.createdBy = 'system';
        agentParty.userId = agent.userId;
        agentParty.partyType = PartyType.BUYER_AGENT;
        agentParty.verified = true;
        agentParty.enabled = true;
        agentParty.transaction = transaction;

        await entityManager.save(agentParty);

        // Step 6: Create BrokerageTransactionAgreement
        const agreement = new BrokerageTransactionAgreementEntity();
        agreement.createdBy = 'system';
        agreement.agent = agent;
        agreement.transaction = transaction;
        agreement.transactionAgreementStatus =
          TransactionAgreementStatus.PENDING;
        agreement.startDate = request.startDate;
        agreement.endDate = request.endDate;
        agreement.data = JSON.stringify({ commission: request.commission });
        agreement.signedAt = undefined;

        await entityManager.save(agreement);

        return transaction.id;
      },
    );

    const response = new CreateBrokerageTransactionResponse();
    response.id = transactionId;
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
