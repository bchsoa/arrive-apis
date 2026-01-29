import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository, InjectDataSource } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import {
  CreateBrokerageTransactionRequest,
  UpdateBrokerageTransactionRequest,
  UpdateDraftBrokerageTransactionRequest,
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
import { LoggerService } from '@hsoa/hsoa-library-logging';
import {
  UserClient,
  CreateUserRequest,
  CreateUserResponse,
} from '@hsoa/hsoa-api-auth';
import { DocumentTypeClient, DocumentType } from '@hsoa/hsoa-api-documents';
import { withMicroserviceErrorHandling } from '@hsoa/hsoa-library-commons';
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
    private readonly logger: LoggerService,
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
        const existingUser = await withMicroserviceErrorHandling(
          () => this.userClient.findByEmail(party.email!),
          `Failed to lookup user by email ${party.email}`,
          this.logger,
          TransactionsService.name,
        );
        userId = existingUser.user.id;
      } catch (error: unknown) {
        // Only create user if not found (404), other errors should propagate
        if (error instanceof NotFoundException) {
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

          const createdUser =
            await withMicroserviceErrorHandling<CreateUserResponse>(
              () => this.userClient.create(createUserRequest),
              `Failed to create user for party ${party.email}`,
              this.logger,
              TransactionsService.name,
            );
          userId = createdUser.id;
        } else {
          // Other errors (500, 400, etc.) should propagate
          throw error;
        }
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
        transaction.status = request.isDraft
          ? TransactionStatus.DRAFT
          : TransactionStatus.PENDING;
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
        agreement.transactionAgreementStatus = request.isDraft
          ? TransactionAgreementStatus.DRAFT
          : TransactionAgreementStatus.PENDING;
        agreement.startDate = request.startDate;
        agreement.endDate = request.endDate;
        agreement.data = JSON.stringify({
          commission: request.commission,
          commissionBasedOn: request.commissionBasedOn,
          commissionFee: request.commissionFee,
          commissionOtherAmount: request.commissionOtherAmount,
          agentToBuyerNotes: request.agentToBuyerNotes,
        });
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

  async findByEnvelopeId(
    envelopeId: string,
  ): Promise<GetBrokerageTransactionsResponse> {
    const transaction = await this.brokerageTransactionRepository.findOne({
      where: { envelopeId: envelopeId },
      relations: [
        'buyerAgent',
        'sellerAgent',
        'transactionAgreements',
        'transactionDocuments',
      ],
    });

    if (!transaction) {
      throw new NotFoundException(
        `Brokerage transaction with envelopeId ${envelopeId} not found`,
      );
    }

    // Fetch document types for enrichment
    const documentTypeMap = await this.fetchDocumentTypesForTransactions([
      transaction,
    ]);

    const response = new GetBrokerageTransactionsResponse();
    response.transactions = convertBrokerageTransactionEntities(
      [transaction],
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
   * Updates an existing draft transaction with new buyer/co-buyer info and contract terms.
   * This is used when finalizing a draft agreement - it updates all records before
   * the DocuSign envelope is created.
   */
  async updateDraft(
    id: string,
    request: UpdateDraftBrokerageTransactionRequest,
  ): Promise<void> {
    const transaction = await this.findTransactionOrThrow(id);
    const { buyers, cobuyers } = this.extractAndValidateBuyerParties(request);
    const { existingBuyerParty, existingCobuyerParties } =
      await this.getExistingPartiesForTransaction(id);

    await this.dataSource.transaction(async (entityManager) => {
      await this.updatePrimaryBuyerUser(existingBuyerParty, buyers[0]);

      await this.syncCobuyerParties(
        cobuyers,
        existingCobuyerParties,
        transaction,
        entityManager,
      );

      await this.updateTransactionStatusIfFinalizing(
        transaction,
        request,
        entityManager,
      );

      await this.updateAgreementRecord(transaction, request, entityManager);
    });
  }

  private async findTransactionOrThrow(
    id: string,
  ): Promise<BrokerageTransactionEntity> {
    const transaction = await this.brokerageTransactionRepository.findOne({
      where: { id },
      relations: ['transactionAgreements'],
    });

    if (!transaction) {
      throw new NotFoundException(
        `Brokerage transaction with ID ${id} not found`,
      );
    }

    return transaction;
  }

  private extractAndValidateBuyerParties(
    request: UpdateDraftBrokerageTransactionRequest,
  ): { buyers: CreatePartyRequest[]; cobuyers: CreatePartyRequest[] } {
    const buyers = request.parties.filter(
      (p) => p.partyType === PartyType.BUYER,
    );
    const cobuyers = request.parties.filter(
      (p) => p.partyType === PartyType.COBUYER,
    );

    if (buyers.length !== 1) {
      throw new Error('Exactly one BUYER party is required');
    }

    return { buyers, cobuyers };
  }

  private async getExistingPartiesForTransaction(id: string): Promise<{
    existingBuyerParty: PartyEntity | undefined;
    existingCobuyerParties: PartyEntity[];
  }> {
    const existingParties = await this.partyRepository.find({
      where: { transaction: { id } },
    });

    return {
      existingBuyerParty: existingParties.find(
        (p) => p.partyType === PartyType.BUYER,
      ),
      existingCobuyerParties: existingParties.filter(
        (p) => p.partyType === PartyType.COBUYER,
      ),
    };
  }

  private async updatePrimaryBuyerUser(
    existingBuyerParty: PartyEntity | undefined,
    buyerRequest: CreatePartyRequest,
  ): Promise<void> {
    if (existingBuyerParty) {
      await this.updateUserFromPartyRequest(
        buyerRequest,
        existingBuyerParty.userId,
      );
    }
  }

  private async syncCobuyerParties(
    requestedCobuyers: CreatePartyRequest[],
    existingCobuyerParties: PartyEntity[],
    transaction: BrokerageTransactionEntity,
    entityManager: EntityManager,
  ): Promise<void> {
    const existingCobuyerMap = await this.buildExistingCobuyerEmailMap(
      existingCobuyerParties,
    );
    const processedEmails = new Set<string>();

    for (const cobuyer of requestedCobuyers) {
      const existingParty = existingCobuyerMap.get(cobuyer.email!);

      if (existingParty) {
        await this.updateUserFromPartyRequest(cobuyer, existingParty.userId);
        processedEmails.add(cobuyer.email!);
      } else {
        await this.createNewCobuyerParty(cobuyer, transaction, entityManager);
      }
    }

    await this.removeDeletedCobuyers(
      existingCobuyerMap,
      processedEmails,
      entityManager,
    );
  }

  private async buildExistingCobuyerEmailMap(
    existingCobuyerParties: PartyEntity[],
  ): Promise<Map<string, PartyEntity>> {
    const map = new Map<string, PartyEntity>();

    for (const party of existingCobuyerParties) {
      const user = await withMicroserviceErrorHandling(
        () => this.userClient.findOne(party.userId),
        `Failed to retrieve user ${party.userId}`,
        this.logger,
        TransactionsService.name,
      );
      map.set(user.user.email, party);
    }

    return map;
  }

  private async createNewCobuyerParty(
    cobuyer: CreatePartyRequest,
    transaction: BrokerageTransactionEntity,
    entityManager: EntityManager,
  ): Promise<void> {
    const userId = await this.findOrCreateUserForCobuyer(cobuyer);

    const partyEntity = new PartyEntity();
    partyEntity.createdBy = 'system';
    partyEntity.userId = userId;
    partyEntity.partyType = PartyType.COBUYER;
    partyEntity.verified = true;
    partyEntity.enabled = true;
    partyEntity.transaction = transaction;

    await entityManager.save(partyEntity);
  }

  private async findOrCreateUserForCobuyer(
    cobuyer: CreatePartyRequest,
  ): Promise<string> {
    try {
      const existingUser = await withMicroserviceErrorHandling(
        () => this.userClient.findByEmail(cobuyer.email!),
        `Failed to lookup user by email ${cobuyer.email}`,
        this.logger,
        TransactionsService.name,
      );
      return existingUser.user.id;
    } catch (error: unknown) {
      // Only create user if not found (404), other errors should propagate
      if (error instanceof NotFoundException) {
        return this.createNewUserFromPartyRequest(cobuyer);
      }
      throw error;
    }
  }

  private async createNewUserFromPartyRequest(
    party: CreatePartyRequest,
  ): Promise<string> {
    const createUserRequest = new CreateUserRequest();
    createUserRequest.provider = 'local';
    createUserRequest.username = party.email!.split('@')[0];
    createUserRequest.password = 'TempPassword123!';
    createUserRequest.firstName = party.firstName!;
    createUserRequest.middleName = party.middleName;
    createUserRequest.lastName = party.lastName!;
    createUserRequest.email = party.email!;
    createUserRequest.phone = party.phone!;
    createUserRequest.address1 = party.address1;
    createUserRequest.address2 = party.address2;
    createUserRequest.city = party.city;
    createUserRequest.state = party.state;
    createUserRequest.postalCode = party.postalCode;
    createUserRequest.sourceSystem = 'ARRIVE';
    createUserRequest.verified = false;
    createUserRequest.enabled = true;

    const createdUser = await withMicroserviceErrorHandling(
      () => this.userClient.create(createUserRequest),
      `Failed to create user for party ${party.email}`,
      this.logger,
      TransactionsService.name,
    );
    return createdUser.id;
  }

  private async removeDeletedCobuyers(
    existingCobuyerMap: Map<string, PartyEntity>,
    processedEmails: Set<string>,
    entityManager: EntityManager,
  ): Promise<void> {
    for (const [email, party] of existingCobuyerMap) {
      if (!processedEmails.has(email)) {
        await entityManager.remove(party);
      }
    }
  }

  private async updateTransactionStatusIfFinalizing(
    transaction: BrokerageTransactionEntity,
    request: UpdateDraftBrokerageTransactionRequest,
    entityManager: EntityManager,
  ): Promise<void> {
    if (request.state) {
      transaction.state = request.state;
    }

    const isFinalizing =
      !request.isDraft && transaction.status === TransactionStatus.DRAFT;
    if (isFinalizing) {
      transaction.status = TransactionStatus.PENDING;
    }

    await entityManager.save(transaction);
  }

  private async updateAgreementRecord(
    transaction: BrokerageTransactionEntity,
    request: UpdateDraftBrokerageTransactionRequest,
    entityManager: EntityManager,
  ): Promise<void> {
    const agreement = transaction.transactionAgreements?.[0];
    if (!agreement) return;

    agreement.startDate = request.startDate;
    agreement.endDate = request.endDate;
    agreement.data = JSON.stringify({
      commission: request.commission,
      commissionBasedOn: request.commissionBasedOn,
      commissionFee: request.commissionFee,
      commissionOtherAmount: request.commissionOtherAmount,
      agentToBuyerNotes: request.agentToBuyerNotes,
    });

    const isFinalizing =
      !request.isDraft &&
      agreement.transactionAgreementStatus === TransactionAgreementStatus.DRAFT;
    if (isFinalizing) {
      agreement.transactionAgreementStatus = TransactionAgreementStatus.PENDING;
    }

    await entityManager.save(agreement);
  }

  /**
   * Helper to update a user record from party request data
   */
  private async updateUserFromPartyRequest(
    partyRequest: CreatePartyRequest,
    userId: string,
  ): Promise<void> {
    const updateRequest = {
      email: partyRequest.email,
      firstName: partyRequest.firstName,
      lastName: partyRequest.lastName,
      phone: partyRequest.phone,
      address1: partyRequest.address1,
      address2: partyRequest.address2,
      city: partyRequest.city,
      state: partyRequest.state,
      postalCode: partyRequest.postalCode,
    };

    await withMicroserviceErrorHandling(
      () => this.userClient.update(userId, updateRequest),
      `Failed to update user ${userId}`,
      this.logger,
      TransactionsService.name,
    );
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
        const response = await withMicroserviceErrorHandling(
          () => this.documentTypeClient.findOne(typeId),
          `Failed to fetch document type ${typeId}`,
          this.logger,
          TransactionsService.name,
        );
        documentTypeMap.set(typeId, response.documentType);
      }),
    );

    return documentTypeMap;
  }
}
