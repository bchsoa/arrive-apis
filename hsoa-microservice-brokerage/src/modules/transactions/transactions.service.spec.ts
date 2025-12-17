import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource, Repository, SelectQueryBuilder } from 'typeorm';
import { TransactionsService } from './transactions.service';
import { BrokerageTransactionEntity } from './entities/transaction.entity';
import { BrokerageTransactionAgreementEntity } from './entities/transaction-agreement.entity';
import { PartyEntity } from '../parties/entities/party.entity';
import { AgentEntity } from '../agents/entities/agent.entity';
import { UserClient } from '@hsoa/hsoa-api-auth';

describe('TransactionsService', () => {
  let service: TransactionsService;
  let transactionRepository: jest.Mocked<
    Repository<BrokerageTransactionEntity>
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
          provide: DataSource,
          useValue: {
            transaction: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<TransactionsService>(TransactionsService);
    transactionRepository = module.get(
      getRepositoryToken(BrokerageTransactionEntity),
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
});
