import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import {
  PostgreSqlContainer,
  StartedPostgreSqlContainer,
} from '@testcontainers/postgresql';
import { SnakeNamingStrategy } from 'typeorm-naming-strategies';
import { NotFoundException } from '@nestjs/common';

import { TransactionsService } from './transactions.service';
import { BrokerageTransactionEntity } from './entities/transaction.entity';
import { PartyEntity } from '../parties/entities/party.entity';
import { AgentEntity } from '../agents/entities/agent.entity';
import { BrokerageTransactionAgreementEntity } from './entities/transaction-agreement.entity';
import {
  CreateBrokerageTransactionRequest,
  CreatePartyRequest,
  PartyType,
  TransactionStatus,
} from '@hsoa/hsoa-api-brokerage';
import { UserClient } from '@hsoa/hsoa-api-auth';

describe('TransactionsService Integration Tests', () => {
  let postgresContainer: StartedPostgreSqlContainer;
  let dataSource: DataSource;
  let transactionsService: TransactionsService;
  let transactionRepository: Repository<BrokerageTransactionEntity>;
  let agentRepository: Repository<AgentEntity>;
  let partyRepository: Repository<PartyEntity>;
  let agreementRepository: Repository<BrokerageTransactionAgreementEntity>;
  let module: TestingModule;
  let mockUserClient: jest.Mocked<UserClient>;

  // Increase timeout for integration tests
  jest.setTimeout(60000);

  // ============================================================================
  // Setup & Teardown
  // ============================================================================

  beforeAll(async () => {
    // Start PostgreSQL testcontainer
    postgresContainer = await new PostgreSqlContainer('postgres:16-alpine')
      .withDatabase('test')
      .withUsername('test')
      .withPassword('test')
      .start();

    // Create DataSource with testcontainer connection
    dataSource = new DataSource({
      type: 'postgres',
      host: postgresContainer.getHost(),
      port: postgresContainer.getPort(),
      username: postgresContainer.getUsername(),
      password: postgresContainer.getPassword(),
      database: postgresContainer.getDatabase(),
      schema: 'brokerage',
      entities: [`${__dirname}/../../modules/**/*.entity.{ts,js}`],
      namingStrategy: new SnakeNamingStrategy(),
      migrations: [`${__dirname}/../../db/migrations/*.{ts,js}`],
      synchronize: false,
      logging: false,
    });

    // Initialize DataSource
    await dataSource.initialize();

    // Create brokerage schema
    await dataSource.query('CREATE SCHEMA IF NOT EXISTS brokerage;');

    // Set search path to brokerage schema
    await dataSource.query('SET search_path TO brokerage, public;');

    // Run migrations to create tables
    await dataSource.runMigrations();

    // Create mock UserClient
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    mockUserClient = {
      findByEmail: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      findOne: jest.fn(),
    } as any;

    // Create NestJS Testing Module
    module = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'postgres',
          host: postgresContainer.getHost(),
          port: postgresContainer.getPort(),
          username: postgresContainer.getUsername(),
          password: postgresContainer.getPassword(),
          database: postgresContainer.getDatabase(),
          schema: 'brokerage',
          entities: [`${__dirname}/../../modules/**/*.entity.{ts,js}`],
          namingStrategy: new SnakeNamingStrategy(),
          synchronize: false,
          logging: false,
        }),
        TypeOrmModule.forFeature([
          BrokerageTransactionEntity,
          PartyEntity,
          AgentEntity,
          BrokerageTransactionAgreementEntity,
        ]),
      ],
      providers: [
        TransactionsService,
        {
          provide: UserClient,
          useValue: mockUserClient,
        },
      ],
    }).compile();

    transactionsService = module.get<TransactionsService>(TransactionsService);
    transactionRepository = module.get<Repository<BrokerageTransactionEntity>>(
      'BrokerageTransactionEntityRepository',
    );
    agentRepository = module.get<Repository<AgentEntity>>(
      'AgentEntityRepository',
    );
    partyRepository = module.get<Repository<PartyEntity>>(
      'PartyEntityRepository',
    );
    agreementRepository = module.get<
      Repository<BrokerageTransactionAgreementEntity>
    >('BrokerageTransactionAgreementEntityRepository');
  });

  afterAll(async () => {
    // Cleanup
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
    if (module) {
      await module.close();
    }
    if (postgresContainer) {
      await postgresContainer.stop();
    }
  });

  beforeEach(async () => {
    await clearDatabase();
    await seedTestAgent();
    jest.clearAllMocks();

    // Default mock behavior for UserClient
    mockUserClient.findByEmail.mockRejectedValue(new Error('User not found'));
    mockUserClient.create.mockResolvedValue({
      id: '550e8400-e29b-41d4-a716-446655440010',
    });
    mockUserClient.update.mockResolvedValue(undefined);
    mockUserClient.findOne.mockResolvedValue({
      user: {
        id: '550e8400-e29b-41d4-a716-446655440010',
        email: 'test@example.com',
      },
    } as any);
  });

  // ============================================================================
  // Helper Functions
  // ============================================================================

  async function clearDatabase(): Promise<void> {
    try {
      await dataSource.query(
        'TRUNCATE TABLE brokerage.brokerage_transaction_agreements RESTART IDENTITY CASCADE;',
      );
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (error) {
      // Table might not exist yet
    }
    try {
      await dataSource.query(
        'TRUNCATE TABLE brokerage.parties RESTART IDENTITY CASCADE;',
      );
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (error) {
      // Table might not exist yet
    }
    try {
      await dataSource.query(
        'TRUNCATE TABLE brokerage.brokerage_transactions RESTART IDENTITY CASCADE;',
      );
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (error) {
      // Table might not exist yet
    }
    try {
      await dataSource.query(
        'TRUNCATE TABLE brokerage.agents RESTART IDENTITY CASCADE;',
      );
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (error) {
      // Table might not exist yet
    }
  }

  async function seedTestAgent(): Promise<void> {
    const agent = new AgentEntity();
    agent.userId = '550e8400-e29b-41d4-a716-446655440001';
    agent.createdBy = 'test';
    await agentRepository.save(agent);
  }

  function createTestPartyRequest(
    partyType: PartyType,
    overrides?: Partial<CreatePartyRequest>,
  ): CreatePartyRequest {
    const request = new CreatePartyRequest();
    request.firstName = overrides?.firstName ?? 'John';
    request.lastName = overrides?.lastName ?? 'Doe';
    request.email = overrides?.email ?? 'john.doe@example.com';
    request.phone = overrides?.phone ?? '+15555555555';
    request.address1 = overrides?.address1 ?? '123 Main St';
    request.address2 = overrides?.address2;
    request.city = overrides?.city ?? 'Wichita';
    request.state = overrides?.state ?? 'KS';
    request.postalCode = overrides?.postalCode ?? '67202';
    request.partyType = partyType;
    request.verified = overrides?.verified ?? true;
    request.enabled = overrides?.enabled ?? true;
    return request;
  }

  function createTestTransactionRequest(
    parties: CreatePartyRequest[],
    overrides?: Partial<CreateBrokerageTransactionRequest>,
  ): CreateBrokerageTransactionRequest {
    const request = new CreateBrokerageTransactionRequest();
    request.parties = parties;
    request.agentId =
      overrides?.agentId ?? '550e8400-e29b-41d4-a716-446655440001';
    request.commission = overrides?.commission ?? 3.0;
    request.state = overrides?.state ?? 'KS';
    request.startDate = overrides?.startDate ?? new Date('2025-01-01');
    request.endDate = overrides?.endDate ?? new Date('2026-01-01');
    request.data = overrides?.data ?? '{}';
    return request;
  }

  // ============================================================================
  // Tests: create()
  // ============================================================================

  describe('create()', () => {
    it('should create a transaction with one buyer', async () => {
      const buyer = createTestPartyRequest(PartyType.BUYER);
      const request = createTestTransactionRequest([buyer]);

      mockUserClient.create.mockResolvedValueOnce({
        id: 'user-id-1',
      });

      const response = await transactionsService.create(request);

      expect(response).toBeDefined();
      expect(response.id).toBeDefined();

      // Verify transaction was created
      const transaction = await transactionRepository.findOne({
        where: { id: response.id },
      });
      expect(transaction).toBeDefined();
      expect(transaction!.state).toBe('KS');
      expect(transaction!.status).toBe(TransactionStatus.PENDING);

      // Verify buyer party was created
      const parties = await partyRepository.find({
        where: { transaction: { id: response.id } },
      });
      const buyerParty = parties.find((p) => p.partyType === PartyType.BUYER);
      expect(buyerParty).toBeDefined();
      expect(buyerParty!.userId).toBe('user-id-1');

      // Verify agent party was created
      const agentParty = parties.find(
        (p) => p.partyType === PartyType.BUYER_AGENT,
      );
      expect(agentParty).toBeDefined();

      // Verify agreement was created
      const agreements = await agreementRepository.find({
        where: { transaction: { id: response.id } },
      });
      expect(agreements).toHaveLength(1);
      expect(agreements[0].data).toContain('"commission":3');
    });

    it('should create a transaction with one buyer and one co-buyer', async () => {
      const buyer = createTestPartyRequest(PartyType.BUYER, {
        email: 'buyer@example.com',
      });
      const cobuyer = createTestPartyRequest(PartyType.COBUYER, {
        firstName: 'Jane',
        lastName: 'Smith',
        email: 'cobuyer@example.com',
      });
      const request = createTestTransactionRequest([buyer, cobuyer]);

      mockUserClient.create
        .mockResolvedValueOnce({ id: 'buyer-user-id' })
        .mockResolvedValueOnce({ id: 'cobuyer-user-id' });

      const response = await transactionsService.create(request);

      expect(response).toBeDefined();
      expect(response.id).toBeDefined();

      // Verify both buyer and cobuyer parties were created
      const parties = await partyRepository.find({
        where: { transaction: { id: response.id } },
      });

      const buyerParty = parties.find((p) => p.partyType === PartyType.BUYER);
      expect(buyerParty).toBeDefined();
      expect(buyerParty!.userId).toBe('buyer-user-id');

      const cobuyerParty = parties.find(
        (p) => p.partyType === PartyType.COBUYER,
      );
      expect(cobuyerParty).toBeDefined();
      expect(cobuyerParty!.userId).toBe('cobuyer-user-id');

      // Total parties should be: 1 buyer + 1 cobuyer + 1 agent = 3
      expect(parties).toHaveLength(3);
    });

    it('should create a transaction with one buyer and multiple co-buyers', async () => {
      const buyer = createTestPartyRequest(PartyType.BUYER, {
        email: 'buyer@example.com',
      });
      const cobuyer1 = createTestPartyRequest(PartyType.COBUYER, {
        firstName: 'Jane',
        email: 'cobuyer1@example.com',
      });
      const cobuyer2 = createTestPartyRequest(PartyType.COBUYER, {
        firstName: 'Bob',
        email: 'cobuyer2@example.com',
      });
      const request = createTestTransactionRequest([buyer, cobuyer1, cobuyer2]);

      mockUserClient.create
        .mockResolvedValueOnce({ id: 'buyer-user-id' })
        .mockResolvedValueOnce({ id: 'cobuyer1-user-id' })
        .mockResolvedValueOnce({ id: 'cobuyer2-user-id' });

      const response = await transactionsService.create(request);

      const parties = await partyRepository.find({
        where: { transaction: { id: response.id } },
      });

      const cobuyers = parties.filter((p) => p.partyType === PartyType.COBUYER);
      expect(cobuyers).toHaveLength(2);

      // Total parties: 1 buyer + 2 cobuyers + 1 agent = 4
      expect(parties).toHaveLength(4);
    });

    it('should reuse existing user and update their info if email already exists', async () => {
      const buyer = createTestPartyRequest(PartyType.BUYER, {
        email: 'existing@example.com',
        firstName: 'Updated',
        lastName: 'Name',
      });
      const request = createTestTransactionRequest([buyer]);

      mockUserClient.findByEmail.mockResolvedValueOnce({
        user: { id: 'existing-user-id' },
      } as any);

      const response = await transactionsService.create(request);

      // Verify findByEmail was called
      expect(mockUserClient.findByEmail).toHaveBeenCalledWith(
        'existing@example.com',
      );

      // Verify create was NOT called (user already exists)
      expect(mockUserClient.create).not.toHaveBeenCalled();

      // Verify update WAS called with new info
      expect(mockUserClient.update).toHaveBeenCalledWith('existing-user-id', {
        firstName: 'Updated',
        middleName: undefined,
        lastName: 'Name',
        phone: '+15555555555',
        address1: '123 Main St',
        address2: undefined,
        city: 'Wichita',
        state: 'KS',
        postalCode: '67202',
      });

      // Verify party was created with existing user ID
      const parties = await partyRepository.find({
        where: { transaction: { id: response.id } },
      });
      const buyerParty = parties.find((p) => p.partyType === PartyType.BUYER);
      expect(buyerParty!.userId).toBe('existing-user-id');
    });

    it('should throw error if no buyer is provided', async () => {
      const cobuyer = createTestPartyRequest(PartyType.COBUYER);
      const request = createTestTransactionRequest([cobuyer]);

      await expect(transactionsService.create(request)).rejects.toThrow(
        'Exactly one BUYER party is required',
      );
    });

    it('should throw error if multiple buyers are provided', async () => {
      const buyer1 = createTestPartyRequest(PartyType.BUYER, {
        email: 'buyer1@example.com',
      });
      const buyer2 = createTestPartyRequest(PartyType.BUYER, {
        email: 'buyer2@example.com',
      });
      const request = createTestTransactionRequest([buyer1, buyer2]);

      await expect(transactionsService.create(request)).rejects.toThrow(
        'Exactly one BUYER party is required',
      );
    });

    it('should throw error if no agents are available', async () => {
      // Clear agents table
      await dataSource.query(
        'TRUNCATE TABLE brokerage.agents RESTART IDENTITY CASCADE;',
      );

      const buyer = createTestPartyRequest(PartyType.BUYER);
      const request = createTestTransactionRequest([buyer]);

      await expect(transactionsService.create(request)).rejects.toThrow(
        NotFoundException,
      );
      await expect(transactionsService.create(request)).rejects.toThrow(
        'No agents available in the system',
      );
    });
  });

  // ============================================================================
  // Tests: findAll()
  // ============================================================================

  describe('findAll()', () => {
    it('should return empty array when no transactions exist', async () => {
      const response = await transactionsService.findAll();

      expect(response.transactions).toBeDefined();
      expect(response.transactions).toHaveLength(0);
    });

    it('should return all transactions', async () => {
      const buyer1 = createTestPartyRequest(PartyType.BUYER, {
        email: 'buyer1@example.com',
      });
      const buyer2 = createTestPartyRequest(PartyType.BUYER, {
        email: 'buyer2@example.com',
      });

      mockUserClient.create
        .mockResolvedValueOnce({ id: 'user-1' })
        .mockResolvedValueOnce({ id: 'user-2' });

      await transactionsService.create(createTestTransactionRequest([buyer1]));
      await transactionsService.create(createTestTransactionRequest([buyer2]));

      const response = await transactionsService.findAll();

      expect(response.transactions).toHaveLength(2);
    });
  });

  // ============================================================================
  // Tests: findOne()
  // ============================================================================

  describe('findOne()', () => {
    it('should return transaction by ID', async () => {
      const buyer = createTestPartyRequest(PartyType.BUYER);
      const request = createTestTransactionRequest([buyer]);

      mockUserClient.create.mockResolvedValueOnce({ id: 'user-1' });

      const created = await transactionsService.create(request);
      const found = await transactionsService.findOne(created.id);

      expect(found.transaction).toBeDefined();
      expect(found.transaction.id).toBe(created.id);
      expect(found.transaction.state).toBe('KS');
    });

    it('should throw NotFoundException for non-existent ID', async () => {
      const fakeId = '550e8400-e29b-41d4-a716-446655440099';

      await expect(transactionsService.findOne(fakeId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
