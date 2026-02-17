import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import {
  DataSource,
  EntityManager,
  Repository,
  SelectQueryBuilder,
} from 'typeorm';
import { TransactionsService } from './transactions.service';
import { BrokerageTransactionEntity } from './entities/transaction.entity';
import { BrokerageTransactionAgreementEntity } from './entities/transaction-agreement.entity';
import { PartyEntity } from '../parties/entities/party.entity';
import { AgentEntity } from '../agents/entities/agent.entity';
import { UserClient } from '@hsoa/hsoa-api-auth';
import { DocumentTypeClient } from '@hsoa/hsoa-api-documents';
import {
  TransactionStatus,
  TransactionAgreementStatus,
  PartyType,
  CommissionBasedOn,
} from '@hsoa/hsoa-api-brokerage';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import { PartiesService } from '../parties/parties.service';
import { PartyConverter } from '../parties/converters/party.converter';
import { BrokerageTransactionConverter } from './converters/brokerage-transaction.converter';
import { NotFoundException } from '@nestjs/common';

describe('TransactionsService', () => {
  let service: TransactionsService;
  let transactionRepository: jest.Mocked<
    Repository<BrokerageTransactionEntity>
  >;
  let agreementRepository: jest.Mocked<
    Repository<BrokerageTransactionAgreementEntity>
  >;
  let partyRepository: jest.Mocked<Repository<PartyEntity>>;
  let agentRepository: jest.Mocked<Repository<AgentEntity>>;
  let userClient: jest.Mocked<UserClient>;
  let partiesService: jest.Mocked<PartiesService>;
  let dataSource: jest.Mocked<DataSource>;

  const mockQueryBuilder = {
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    getMany: jest.fn(),
  } as unknown as jest.Mocked<SelectQueryBuilder<BrokerageTransactionEntity>>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TransactionsService,
        {
          provide: getRepositoryToken(BrokerageTransactionEntity),
          useValue: {
            find: jest.fn(),
            findOne: jest.fn(),
            save: jest.fn(),
            createQueryBuilder: jest.fn().mockReturnValue(mockQueryBuilder),
          },
        },
        {
          provide: getRepositoryToken(PartyEntity),
          useValue: {
            save: jest.fn(),
            find: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(AgentEntity),
          useValue: {
            findOne: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(BrokerageTransactionAgreementEntity),
          useValue: {
            save: jest.fn(),
            update: jest.fn(),
          },
        },
        {
          provide: UserClient,
          useValue: {
            findByEmail: jest.fn(),
            create: jest.fn(),
            findOne: jest.fn(),
          },
        },
        {
          provide: DocumentTypeClient,
          useValue: {
            findOne: jest.fn().mockResolvedValue({
              documentType: {
                id: 'type-1',
                documentTypeCode: 'BAA',
                documentTypeName: 'Buyer Agency Agreement',
                documentTypeDescription: 'Agreement between buyer and agent',
              },
            }),
          },
        },
        {
          provide: DataSource,
          useValue: {
            transaction: jest.fn(),
          },
        },
        {
          provide: LoggerService,
          useValue: {
            info: jest.fn(),
            error: jest.fn(),
            warn: jest.fn(),
            debug: jest.fn(),
          },
        },
        {
          provide: PartiesService,
          useValue: {
            update: jest.fn(),
            delete: jest.fn(),
          },
        },
        {
          provide: PartyConverter,
          useValue: {
            convertToModel: jest.fn(),
            convertManyToModels: jest.fn(),
            convertToEntity: jest.fn(),
            convertCreateRequestToEntity: jest
              .fn()
              .mockImplementation((input) => {
                const entity = new PartyEntity();
                entity.partyType = input.partyType;
                entity.email = input.email;
                entity.firstName = input.firstName;
                entity.lastName = input.lastName;
                return entity;
              }),
            convertUserToEntity: jest.fn().mockImplementation((input) => {
              const entity = new PartyEntity();
              entity.email = input.email;
              entity.firstName = input.firstName ?? '';
              entity.lastName = input.lastName ?? '';
              return entity;
            }),
          },
        },
        {
          provide: BrokerageTransactionConverter,
          useValue: {
            convertToModel: jest
              .fn()
              .mockImplementation((entity) => Promise.resolve(entity)),
            convertManyToModels: jest
              .fn()
              .mockImplementation((entities) => Promise.resolve(entities)),
          },
        },
      ],
    }).compile();

    service = module.get<TransactionsService>(TransactionsService);
    transactionRepository = module.get(
      getRepositoryToken(BrokerageTransactionEntity),
    );
    agreementRepository = module.get(
      getRepositoryToken(BrokerageTransactionAgreementEntity),
    );
    partyRepository = module.get(getRepositoryToken(PartyEntity));
    agentRepository = module.get(getRepositoryToken(AgentEntity));
    userClient = module.get(UserClient);
    partiesService = module.get(PartiesService);
    dataSource = module.get(DataSource);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return all transactions when no agentUserId is provided', async () => {
      const mockTransactions: Partial<BrokerageTransactionEntity>[] = [
        { id: 'tx-1', title: 'Transaction 1' },
        { id: 'tx-2', title: 'Transaction 2' },
      ];

      mockQueryBuilder.getMany.mockResolvedValue(
        mockTransactions as BrokerageTransactionEntity[],
      );

      const result = await service.findAll();

      expect(transactionRepository.createQueryBuilder).toHaveBeenCalledWith(
        'transaction',
      );
      expect(mockQueryBuilder.leftJoinAndSelect).toHaveBeenCalledTimes(5);
      expect(mockQueryBuilder.where).not.toHaveBeenCalled();
      expect(result.transactions).toHaveLength(2);
    });

    it('should filter transactions by agentUserId when provided', async () => {
      const agentUserId = 'agent-user-123';
      const mockTransactions: Partial<BrokerageTransactionEntity>[] = [
        { id: 'tx-1', title: 'Transaction 1' },
      ];

      mockQueryBuilder.getMany.mockResolvedValue(
        mockTransactions as BrokerageTransactionEntity[],
      );

      const result = await service.findAll(agentUserId);

      expect(transactionRepository.createQueryBuilder).toHaveBeenCalledWith(
        'transaction',
      );
      expect(mockQueryBuilder.where).toHaveBeenCalledWith(
        'buyerAgent.userId = :agentUserId',
        { agentUserId },
      );
      expect(result.transactions).toHaveLength(1);
    });

    it('should return empty array when no transactions match agentUserId', async () => {
      const agentUserId = 'non-existent-agent';
      mockQueryBuilder.getMany.mockResolvedValue([]);

      const result = await service.findAll(agentUserId);

      expect(mockQueryBuilder.where).toHaveBeenCalledWith(
        'buyerAgent.userId = :agentUserId',
        { agentUserId },
      );
      expect(result.transactions).toHaveLength(0);
    });
  });

  describe('update', () => {
    const transactionId = 'tx-123';
    const mockTransaction: Partial<BrokerageTransactionEntity> = {
      id: transactionId,
      title: 'Test Transaction',
      status: TransactionStatus.ACTIVE,
    };

    let mockDataSource: any;
    let mockEntityManager: Partial<EntityManager>;

    beforeEach(() => {
      transactionRepository.findOne.mockResolvedValue(
        mockTransaction as BrokerageTransactionEntity,
      );
      transactionRepository.save.mockResolvedValue(
        mockTransaction as BrokerageTransactionEntity,
      );
      agreementRepository.update.mockResolvedValue({ affected: 1 } as any);

      // Mock entity manager for transactions
      mockEntityManager = {
        save: jest.fn().mockResolvedValue(mockTransaction),
        update: jest.fn().mockResolvedValue({ affected: 1 }),
      };

      // Mock dataSource.transaction to execute the callback with mockEntityManager
      mockDataSource = service['dataSource'];
      mockDataSource.transaction = jest
        .fn()
        .mockImplementation(async (callback) => {
          return await callback(mockEntityManager);
        });
    });

    it('should update agreement status to COMPLETED when transaction status becomes COMPLETED', async () => {
      await service.update(transactionId, {
        status: TransactionStatus.COMPLETED,
      });

      expect(transactionRepository.findOne).toHaveBeenCalledWith({
        where: { id: transactionId },
      });

      // Verify database transaction was used
      expect(mockDataSource.transaction).toHaveBeenCalled();

      // Verify entityManager.save was called for transaction
      expect(mockEntityManager.save).toHaveBeenCalledWith(
        expect.objectContaining({
          id: transactionId,
          status: TransactionStatus.COMPLETED,
        }),
      );

      // Verify entityManager.update was called for agreements
      expect(mockEntityManager.update).toHaveBeenCalledWith(
        expect.anything(),
        { transaction: { id: transactionId } },
        {
          transactionAgreementStatus: TransactionAgreementStatus.COMPLETED,
          signedAt: expect.any(Date),
        },
      );
    });

    it('should NOT update agreement status when transaction status is not COMPLETED', async () => {
      await service.update(transactionId, {
        status: TransactionStatus.ACTIVE,
      });

      expect(transactionRepository.save).toHaveBeenCalled();
      expect(agreementRepository.update).not.toHaveBeenCalled();
    });

    it('should NOT update agreement status when updating non-status fields', async () => {
      await service.update(transactionId, {
        title: 'New Title',
      });

      expect(transactionRepository.save).toHaveBeenCalled();
      expect(agreementRepository.update).not.toHaveBeenCalled();
    });
  });

  describe('create', () => {
    const mockAgent: Partial<AgentEntity> = {
      id: 'agent-1',
      userId: 'user-agent-1',
    };

    const mockEntityManager = {
      save: jest.fn().mockImplementation((entity) => {
        // Assign an ID to transaction entities when saved
        if (entity instanceof BrokerageTransactionEntity) {
          entity.id = 'tx-new-123';
        }
        return Promise.resolve(entity);
      }),
    };

    beforeEach(() => {
      agentRepository.findOne.mockResolvedValue(mockAgent as AgentEntity);
      userClient.findByEmail.mockRejectedValue(
        new NotFoundException('User not found'),
      );
      userClient.create.mockResolvedValue({ id: 'new-user-id' } as any);
      userClient.findOne.mockResolvedValue({
        user: {
          id: 'user-agent-1',
          email: 'agent@example.com',
          firstName: 'Agent',
          lastName: 'Smith',
        },
      } as any);

      dataSource.transaction = jest
        .fn()
        .mockImplementation(async (callback) => {
          return await callback(mockEntityManager);
        });
    });

    it('should create a transaction with buyer and co-buyers', async () => {
      const request = {
        agentId: 'user-agent-1',
        parties: [
          {
            id: 'party-buyer-1',
            email: 'buyer@example.com',
            firstName: 'John',
            lastName: 'Doe',
            phone: '555-1234',
            partyType: PartyType.BUYER,
          },
          {
            id: 'party-cobuyer-1',
            email: 'cobuyer@example.com',
            firstName: 'Jane',
            lastName: 'Doe',
            phone: '555-5678',
            partyType: PartyType.COBUYER,
          },
        ],
        state: 'CA',
        isDraft: true,
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-12-31'),
        commission: 3.0,
        commissionFee: 5000,
        commissionBasedOn: CommissionBasedOn.PURCHASE_PRICE,
      };

      const result = await service.create(request);

      expect(agentRepository.findOne).toHaveBeenCalledWith({
        where: { userId: 'user-agent-1' },
        relations: ['offices'],
      });
      expect(userClient.findByEmail).toHaveBeenCalledTimes(2);
      expect(userClient.create).toHaveBeenCalledTimes(2);
      expect(dataSource.transaction).toHaveBeenCalled();
      expect(mockEntityManager.save).toHaveBeenCalledWith(
        expect.objectContaining({
          state: 'CA',
          status: TransactionStatus.DRAFT,
        }),
      );
      expect(result.id).toBeDefined();
    });

    it('should throw error if no agent found', async () => {
      agentRepository.findOne.mockResolvedValue(null);

      const request = {
        agentId: 'non-existent-agent',
        parties: [
          {
            id: 'party-buyer-1',
            email: 'buyer@example.com',
            firstName: 'John',
            lastName: 'Doe',
            partyType: PartyType.BUYER,
          },
        ],
        state: 'CA',
        isDraft: false,
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-12-31'),
        commission: 3.0,
        commissionBasedOn: CommissionBasedOn.PURCHASE_PRICE,
      };

      await expect(service.create(request)).rejects.toThrow(
        'No agents available in the system',
      );
    });

    it('should use existing user if email already exists', async () => {
      userClient.findByEmail.mockResolvedValue({
        user: { id: 'existing-user-id', email: 'buyer@example.com' },
      } as any);

      const request = {
        agentId: 'user-agent-1',
        parties: [
          {
            id: 'party-buyer-1',
            email: 'buyer@example.com',
            firstName: 'John',
            lastName: 'Doe',
            partyType: PartyType.BUYER,
          },
        ],
        state: 'CA',
        isDraft: false,
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-12-31'),
        commission: 3.0,
        commissionBasedOn: CommissionBasedOn.PURCHASE_PRICE,
      };

      await service.create(request);

      expect(userClient.findByEmail).toHaveBeenCalledWith('buyer@example.com');
      expect(userClient.create).not.toHaveBeenCalled();
    });
  });

  describe('updateDraft', () => {
    const transactionId = 'tx-draft-123';
    const mockTransaction: Partial<BrokerageTransactionEntity> = {
      id: transactionId,
      status: TransactionStatus.DRAFT,
      transactionAgreements: [
        {
          id: 'agreement-1',
          transactionAgreementStatus: TransactionAgreementStatus.DRAFT,
        } as BrokerageTransactionAgreementEntity,
      ],
      parties: [],
    };

    const mockExistingBuyerParty: Partial<PartyEntity> = {
      id: 'party-buyer-1',
      userId: 'user-buyer-1',
      email: 'buyer@example.com',
      partyType: PartyType.BUYER,
    };

    const mockExistingCoBuyerParty: Partial<PartyEntity> = {
      id: 'party-cobuyer-1',
      userId: 'user-cobuyer-1',
      email: 'cobuyer@example.com',
      partyType: PartyType.COBUYER,
    };

    const mockEntityManager = {
      save: jest.fn().mockImplementation((entity) => Promise.resolve(entity)),
      getRepository: jest.fn().mockReturnValue({
        findOne: jest.fn(),
        save: jest.fn(),
        delete: jest.fn(),
      }),
    };

    beforeEach(() => {
      mockTransaction.status = TransactionStatus.DRAFT;

      transactionRepository.findOne.mockResolvedValue(
        mockTransaction as BrokerageTransactionEntity,
      );
      partyRepository.find.mockResolvedValue([
        mockExistingBuyerParty as PartyEntity,
        mockExistingCoBuyerParty as PartyEntity,
      ]);

      partiesService.update.mockClear();
      partiesService.update.mockResolvedValue(undefined);
      partiesService.delete.mockClear();
      partiesService.delete.mockResolvedValue(1);

      dataSource.transaction = jest
        .fn()
        .mockImplementation(async (callback) => {
          return await callback(mockEntityManager);
        });
    });

    it('should update buyer and co-buyers in a draft transaction', async () => {
      const request = {
        agentId: 'user-agent-1',
        parties: [
          {
            id: 'party-buyer-1',
            email: 'buyer@example.com',
            firstName: 'John',
            lastName: 'Smith',
            partyType: PartyType.BUYER,
          },
          {
            email: 'cobuyer@example.com',
            firstName: 'Jane',
            lastName: 'Smith',
            partyType: PartyType.COBUYER,
            id: 'party-cobuyer-1',
          },
        ],
        state: 'CA',
        isDraft: true,
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-12-31'),
        commission: 3.0,
        commissionBasedOn: CommissionBasedOn.PURCHASE_PRICE,
      };

      await service.updateDraft(transactionId, request);

      expect(transactionRepository.findOne).toHaveBeenCalledWith({
        where: { id: transactionId },
        relations: ['transactionAgreements', 'parties'],
      });
      expect(partiesService.update).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'party-buyer-1',
          email: 'buyer@example.com',
          firstName: 'John',
          lastName: 'Smith',
        }),
        mockEntityManager,
      );
      expect(partiesService.update).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'party-cobuyer-1',
          firstName: 'Jane',
          lastName: 'Smith',
        }),
        mockEntityManager,
      );
    });

    it('should delete co-buyers that are not in the request', async () => {
      const mockRemovedCoBuyerParty: Partial<PartyEntity> = {
        id: 'party-cobuyer-2',
        userId: 'user-cobuyer-2',
        email: 'removed-cobuyer@example.com',
        partyType: PartyType.COBUYER,
      };

      partyRepository.find.mockResolvedValue([
        mockExistingBuyerParty as PartyEntity,
        mockExistingCoBuyerParty as PartyEntity,
        mockRemovedCoBuyerParty as PartyEntity,
      ]);

      const request = {
        agentId: 'user-agent-1',
        parties: [
          {
            id: 'party-buyer-1',
            email: 'buyer@example.com',
            firstName: 'John',
            lastName: 'Doe',
            partyType: PartyType.BUYER,
          },
          {
            email: 'cobuyer@example.com',
            firstName: 'Jane',
            lastName: 'Doe',
            partyType: PartyType.COBUYER,
            id: 'party-cobuyer-1',
          },
        ],
        state: 'CA',
        isDraft: true,
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-12-31'),
        commission: 3.0,
        commissionBasedOn: CommissionBasedOn.PURCHASE_PRICE,
      };

      await service.updateDraft(transactionId, request);

      expect(partiesService.delete).toHaveBeenCalledWith(
        { ids: ['party-cobuyer-2'] },
        mockEntityManager,
      );
    });

    it('should update transaction status to PENDING when finalizing draft', async () => {
      const request = {
        agentId: 'user-agent-1',
        parties: [
          {
            id: 'party-buyer-1',
            email: 'buyer@example.com',
            firstName: 'John',
            lastName: 'Doe',
            partyType: PartyType.BUYER,
          },
        ],
        state: 'CA',
        isDraft: false, // Finalizing the draft
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-12-31'),
        commission: 3.0,
        commissionBasedOn: CommissionBasedOn.PURCHASE_PRICE,
      };

      await service.updateDraft(transactionId, request);

      expect(mockEntityManager.save).toHaveBeenCalledWith(
        expect.objectContaining({
          status: TransactionStatus.PENDING,
        }),
      );
    });

    it('should throw error if transaction not found', async () => {
      transactionRepository.findOne.mockResolvedValue(null);

      const request = {
        agentId: 'user-agent-1',
        parties: [
          {
            id: 'party-buyer-1',
            email: 'buyer@example.com',
            firstName: 'John',
            lastName: 'Doe',
            partyType: PartyType.BUYER,
          },
        ],
        state: 'CA',
        isDraft: true,
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-12-31'),
        commission: 3.0,
        commissionBasedOn: CommissionBasedOn.PURCHASE_PRICE,
      };

      await expect(service.updateDraft(transactionId, request)).rejects.toThrow(
        `Transaction with ID ${transactionId} not found`,
      );
    });

    it('should not update co-buyer when partyId is not provided', async () => {
      const request = {
        agentId: 'user-agent-1',
        parties: [
          {
            id: 'party-buyer-1',
            email: 'buyer@example.com',
            firstName: 'John',
            lastName: 'Smith',
            partyType: PartyType.BUYER,
          },
          {
            id: 'party-buyer-2',
            email: 'cobuyer@example.com',
            firstName: 'Jane',
            lastName: 'Smith',
            partyType: PartyType.COBUYER,
          },
        ],
        state: 'CA',
        isDraft: true,
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-12-31'),
        commission: 3.0,
        commissionBasedOn: CommissionBasedOn.PURCHASE_PRICE,
      };

      await service.updateDraft(transactionId, request);

      expect(partiesService.update).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'party-buyer-1',
          email: 'buyer@example.com',
          firstName: 'John',
        }),
        mockEntityManager,
      );

      expect(partiesService.update).toHaveBeenCalledTimes(1);

      expect(partiesService.delete).toHaveBeenCalledWith(
        { ids: ['party-cobuyer-1'] },
        mockEntityManager,
      );
    });

    it('should delete all existing co-buyers when none match by partyId', async () => {
      const mockSecondCoBuyer: Partial<PartyEntity> = {
        id: 'party-cobuyer-2',
        userId: 'user-cobuyer-2',
        email: 'cobuyer2@example.com',
        partyType: PartyType.COBUYER,
      };

      partyRepository.find.mockResolvedValue([
        mockExistingBuyerParty as PartyEntity,
        mockExistingCoBuyerParty as PartyEntity,
        mockSecondCoBuyer as PartyEntity,
      ]);

      const request = {
        agentId: 'user-agent-1',
        parties: [
          {
            id: 'party-buyer-1',
            email: 'buyer@example.com',
            firstName: 'John',
            lastName: 'Doe',
            partyType: PartyType.BUYER,
          },
          {
            email: 'newcobuyer@example.com',
            firstName: 'New',
            lastName: 'CoBuyer',
            partyType: PartyType.COBUYER,
            id: 'non-existent-party-id',
          },
        ],
        state: 'CA',
        isDraft: true,
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-12-31'),
        commission: 3.0,
        commissionBasedOn: CommissionBasedOn.PURCHASE_PRICE,
      };

      await service.updateDraft(transactionId, request);

      expect(partiesService.update).toHaveBeenCalledTimes(1);

      expect(partiesService.delete).toHaveBeenCalledWith(
        { ids: expect.arrayContaining(['party-cobuyer-1', 'party-cobuyer-2']) },
        mockEntityManager,
      );
    });

    it('should not update if transaction status is not DRAFT', async () => {
      transactionRepository.findOne.mockResolvedValue({
        ...mockTransaction,
        status: TransactionStatus.COMPLETED,
      } as BrokerageTransactionEntity);

      const request = {
        agentId: 'user-agent-1',
        parties: [
          {
            id: 'party-buyer-1',
            email: 'buyer@example.com',
            firstName: 'John',
            lastName: 'Doe',
            partyType: PartyType.BUYER,
          },
        ],
        state: 'CA',
        isDraft: true,
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-12-31'),
        commission: 3.0,
        commissionBasedOn: CommissionBasedOn.PURCHASE_PRICE,
      };

      await service.updateDraft(transactionId, request);

      expect(partiesService.update).not.toHaveBeenCalled();
      expect(dataSource.transaction).not.toHaveBeenCalled();
    });
  });
});
