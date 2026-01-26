import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource, Repository, SelectQueryBuilder } from 'typeorm';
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
} from '@hsoa/hsoa-api-brokerage';
import { LoggerService } from '@hsoa/hsoa-library-logging';

describe('TransactionsService', () => {
  let service: TransactionsService;
  let transactionRepository: jest.Mocked<
    Repository<BrokerageTransactionEntity>
  >;
  let agreementRepository: jest.Mocked<
    Repository<BrokerageTransactionAgreementEntity>
  >;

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
      ],
    }).compile();

    service = module.get<TransactionsService>(TransactionsService);
    transactionRepository = module.get(
      getRepositoryToken(BrokerageTransactionEntity),
    );
    agreementRepository = module.get(
      getRepositoryToken(BrokerageTransactionAgreementEntity),
    );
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
      expect(mockQueryBuilder.leftJoinAndSelect).toHaveBeenCalledTimes(4);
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
    let mockEntityManager: any;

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
});
