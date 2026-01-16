import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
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
  CreatePartyRequest,
} from '@hsoa/hsoa-api-brokerage';
import { UserClient, CreateUserRequest } from '@hsoa/hsoa-api-auth';
import { DocumentTypeClient, DocumentType } from '@hsoa/hsoa-api-documents';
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
    private readonly brokerageTransactionRepository: Repository<BrokerageTransactionEntity>,
    @InjectRepository(PartyEntity)
    private readonly partyRepository: Repository<PartyEntity>,
    @InjectRepository(AgentEntity)
    private readonly agentRepository: Repository<AgentEntity>,
    @InjectRepository(BrokerageTransactionAgreementEntity)
    private readonly agreementRepository: Repository<BrokerageTransactionAgreementEntity>,
    private readonly userClient: UserClient,
    private readonly documentTypeClient: DocumentTypeClient,
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async create(
    request: CreateBrokerageTransactionRequest,
  ): Promise<CreateBrokerageTransactionResponse> {
    // Step 1: Validate parties array
    const buyers = request.parties.filter(
      (p) => p.partyType === PartyType.BUYER,
    );
    const cobuyers = request.parties.filter(
      (p) => p.partyType === PartyType.COBUYER,
    );

    if (buyers.length !== 1) {
      throw new Error('Exactly one BUYER party is required');
    }

    // Step 2: Find or create users for all buyer/cobuyer parties
    const partyUserMappings: Array<{
      party: CreatePartyRequest;
      userId: string;
    }> = [];

    for (const party of [...buyers, ...cobuyers]) {
      let userId: string;
      try {
        // Try to find existing user by email
        const existingUser = await this.userClient.findByEmail(party.email!);
        userId = existingUser.user.id;
      } catch {
        // User doesn't exist, create new user in auth.users
        const createUserRequest: CreateUserRequest = {
          provider: 'local',
          username: party.email!.split('@')[0],
          password: 'TempPassword123!',
          firstName: party.firstName!,
          middleName: party.middleName,
          lastName: party.lastName!,
          email: party.email!,
          phone: party.phone!,
          address1: party.address1,
          address2: party.address2,
          city: party.city,
          state: party.state,
          postalCode: party.postalCode,
          sourceSystem: 'ARRIVE',
          verified: false,
          enabled: true,
        };

        const createdUser = await this.userClient.create(createUserRequest);
        userId = createdUser.id;
      }

      partyUserMappings.push({ party, userId });
    }

    // Step 3: Find the agent
    const agent: AgentEntity | null = await this.agentRepository.findOne({
      where: { userId: request.agentId },
    });

    if (!agent) {
      throw new NotFoundException('No agents available in the system');
    }

    // Step 4-7: Create transaction, parties, and agreement in a single transaction
    const transactionId = await this.dataSource.transaction(
      async (entityManager) => {
        // Step 4: Create the transaction with minimal information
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

        // Step 5: Create BUYER and COBUYER party entities
        for (const mapping of partyUserMappings) {
          const partyEntity = new PartyEntity();
          partyEntity.createdBy = 'system';
          partyEntity.userId = mapping.userId;
          partyEntity.partyType = mapping.party.partyType;
          partyEntity.verified = mapping.party.verified ?? true;
          partyEntity.enabled = mapping.party.enabled ?? true;
          partyEntity.transaction = transaction;

          await entityManager.save(partyEntity);
        }

        // Step 6: Create BUYER_AGENT party
        const agentParty = new PartyEntity();
        agentParty.createdBy = 'system';
        agentParty.userId = agent.userId;
        agentParty.partyType = PartyType.BUYER_AGENT;
        agentParty.verified = true;
        agentParty.enabled = true;
        agentParty.transaction = transaction;

        await entityManager.save(agentParty);

        // Step 7: Create BrokerageTransactionAgreement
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

  async findAll(
    agentUserId?: string,
  ): Promise<GetBrokerageTransactionsResponse> {
    const queryBuilder = this.brokerageTransactionRepository
      .createQueryBuilder('transaction')
      .leftJoinAndSelect('transaction.buyerAgent', 'buyerAgent')
      .leftJoinAndSelect('transaction.sellerAgent', 'sellerAgent')
      .leftJoinAndSelect(
        'transaction.transactionAgreements',
        'transactionAgreements',
      )
      .leftJoinAndSelect(
        'transaction.transactionDocuments',
        'transactionDocuments',
      );

    // Filter by agent's userId if provided
    if (agentUserId) {
      queryBuilder.where('buyerAgent.userId = :agentUserId', { agentUserId });
    }

    const transactions = await queryBuilder.getMany();

    // Fetch document types for enrichment
    const documentTypeMap =
      await this.fetchDocumentTypesForTransactions(transactions);

    const response = new GetBrokerageTransactionsResponse();
    response.transactions = convertBrokerageTransactionEntities(
      transactions,
      documentTypeMap,
    );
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

    // Fetch document types for enrichment
    const documentTypeMap = await this.fetchDocumentTypesForTransactions([
      transaction,
    ]);

    const response = new GetBrokerageTransactionResponse();
    response.transaction = convertBrokerageTransactionEntity(
      transaction,
      documentTypeMap,
    );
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
    if (request.envelopeId !== undefined)
      transaction.envelopeId = request.envelopeId;
    if (request.mortgageAddendum !== undefined)
      transaction.mortgageAddendum = request.mortgageAddendum;
    if (request.titleAddendum !== undefined)
      transaction.titleAddendum = request.titleAddendum;
    if (request.insuranceAddendum !== undefined)
      transaction.insuranceAddendum = request.insuranceAddendum;
    if (request.phmSurvey !== undefined)
      transaction.phmSurvey = request.phmSurvey;

    // Use database transaction when updating agreements to ensure atomicity
    if (request.status === TransactionStatus.COMPLETED) {
      await this.dataSource.transaction(async (entityManager) => {
        // Save transaction
        await entityManager.save(transaction);

        // Update associated agreements
        await entityManager.update(
          BrokerageTransactionAgreementEntity,
          { transaction: { id } },
          {
            transactionAgreementStatus: TransactionAgreementStatus.COMPLETED,
            signedAt: new Date(),
          },
        );
      });
    } else {
      // No agreement update needed, just save the transaction
      await this.brokerageTransactionRepository.save(transaction);
    }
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

  /**
   * Fetches document types for all documents in the given transactions
   * and returns a Map for efficient lookup during conversion
   */
  private async fetchDocumentTypesForTransactions(
    transactions: BrokerageTransactionEntity[],
  ): Promise<Map<string, DocumentType>> {
    // Collect all unique document type IDs
    const documentTypeIds = new Set<string>();
    for (const transaction of transactions) {
      if (transaction.transactionDocuments) {
        for (const doc of transaction.transactionDocuments) {
          if (doc.documentTypeId) {
            documentTypeIds.add(doc.documentTypeId);
          }
        }
      }
    }

    // If no document type IDs, return empty map
    if (documentTypeIds.size === 0) {
      return new Map();
    }

    // Fetch all document types in parallel
    const documentTypeMap = new Map<string, DocumentType>();

    await Promise.all(
      Array.from(documentTypeIds).map(async (typeId) => {
        try {
          const response = await this.documentTypeClient.findOne(typeId);
          documentTypeMap.set(typeId, response.documentType);
        } catch (error) {
          // Log error but don't fail - just skip this document type
          console.error(`Failed to fetch document type ${typeId}:`, error);
        }
      }),
    );

    return documentTypeMap;
  }
}
