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
import {
  CreateBrokerageTransactionRequest,
  UpdateBrokerageTransactionRequest,
  CreateBrokerageTransactionResponse,
  GetBrokerageTransactionsResponse,
  GetBrokerageTransactionResponse,
  PropertyType,
  SourceSystem,
  TransactionType,
  TransactionStatus,
  FinancingType,
} from '@hsoa/hsoa-api-brokerage';

describe('TransactionsService Integration Tests', () => {
  let postgresContainer: StartedPostgreSqlContainer;
  let dataSource: DataSource;
  let transactionsService: TransactionsService;
  let transactionRepository: Repository<BrokerageTransactionEntity>;
  let module: TestingModule;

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

    // Run migrations to create tables
    await dataSource.runMigrations();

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
        TypeOrmModule.forFeature([BrokerageTransactionEntity]),
      ],
      providers: [TransactionsService],
    }).compile();

    transactionsService = module.get<TransactionsService>(TransactionsService);
    transactionRepository = module.get<Repository<BrokerageTransactionEntity>>(
      'BrokerageTransactionEntityRepository',
    );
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
  });

  // ============================================================================
  // Helper Functions
  // ============================================================================

  async function clearDatabase(): Promise<void> {
    await dataSource.query(
      'TRUNCATE TABLE brokerage.brokerage_transactions RESTART IDENTITY CASCADE;',
    );
  }

  function createTestTransactionRequest(
    overrides?: Partial<CreateBrokerageTransactionRequest>,
  ): CreateBrokerageTransactionRequest {
    const request = new CreateBrokerageTransactionRequest();
    request.buyerAgentId =
      overrides?.buyerAgentId ?? '550e8400-e29b-41d4-a716-446655440001';
    request.sellerAgentId =
      overrides?.sellerAgentId ?? '550e8400-e29b-41d4-a716-446655440002';
    request.title = overrides?.title ?? 'Test Transaction';
    request.photo = overrides?.photo ?? null;
    request.streetDirectionPrefix = overrides?.streetDirectionPrefix ?? 'N';
    request.streetName = overrides?.streetName ?? 'Main';
    request.streetSuffix = overrides?.streetSuffix ?? 'St';
    request.unitNumber = overrides?.unitNumber ?? '100';
    request.city = overrides?.city ?? 'Wichita';
    request.state = overrides?.state ?? 'KS';
    request.postalCode = overrides?.postalCode ?? '67202';
    request.reviewDate = overrides?.reviewDate ?? new Date('2025-01-15');
    request.isUnderContract = overrides?.isUnderContract ?? false;
    request.contractDate = overrides?.contractDate ?? new Date('2025-01-01');
    request.closedDate = overrides?.closedDate ?? null;
    request.closedReason = overrides?.closedReason ?? null;
    request.financingType =
      overrides?.financingType ?? FinancingType.CONVENTIONAL;
    request.propertyType = overrides?.propertyType ?? PropertyType.RESIDENTIAL;
    request.sourceSystem = overrides?.sourceSystem ?? SourceSystem.ARRIVE;
    request.transactionType =
      overrides?.transactionType ?? TransactionType.SALE;
    request.status = overrides?.status ?? TransactionStatus.PENDING;
    request.isActive = overrides?.isActive ?? true;
    return request;
  }

  // ============================================================================
  // Tests: create()
  // ============================================================================

  describe('create()', () => {
    it('should create a new transaction with all required fields', async () => {
      const request = createTestTransactionRequest();

      const response: CreateBrokerageTransactionResponse =
        await transactionsService.create(request);

      expect(response).toBeDefined();
      expect(response.id).toBeDefined();
      expect(typeof response.id).toBe('string');

      // Verify transaction was saved
      const saved = await transactionRepository.findOne({
        where: { id: response.id },
      });
      expect(saved).toBeDefined();
      expect(saved!.title).toBe(request.title);
      expect(saved!.city).toBe(request.city);
      expect(saved!.propertyType).toBe(request.propertyType);
    });

    it('should create transaction with optional fields', async () => {
      const request = createTestTransactionRequest({
        photo: '/path/to/photo.jpg',
        closedDate: new Date('2025-02-01'),
        closedReason: 'Successfully closed',
      });

      const response = await transactionsService.create(request);

      const saved = await transactionRepository.findOne({
        where: { id: response.id },
      });
      expect(saved!.photo).toBe('/path/to/photo.jpg');
      expect(saved!.closedDate).toEqual(request.closedDate);
      expect(saved!.closedReason).toBe('Successfully closed');
    });

    it('should create transactions with different property types', async () => {
      const propertyTypes = [
        PropertyType.RESIDENTIAL,
        PropertyType.COMMERCIAL,
        PropertyType.LAND,
        PropertyType.MULTI_FAMILY,
      ];

      for (const propertyType of propertyTypes) {
        const request = createTestTransactionRequest({ propertyType });
        const response = await transactionsService.create(request);
        const saved = await transactionRepository.findOne({
          where: { id: response.id },
        });
        expect(saved!.propertyType).toBe(propertyType);
      }
    });
  });

  // ============================================================================
  // Tests: findAll()
  // ============================================================================

  describe('findAll()', () => {
    it('should return empty array when no transactions exist', async () => {
      const response: GetBrokerageTransactionsResponse =
        await transactionsService.findAll();

      expect(response.transactions).toBeDefined();
      expect(response.transactions).toHaveLength(0);
    });

    it('should return all transactions', async () => {
      // Create multiple transactions
      const request1 = createTestTransactionRequest({ title: 'Transaction 1' });
      const request2 = createTestTransactionRequest({ title: 'Transaction 2' });
      const request3 = createTestTransactionRequest({ title: 'Transaction 3' });

      await transactionsService.create(request1);
      await transactionsService.create(request2);
      await transactionsService.create(request3);

      const response = await transactionsService.findAll();

      expect(response.transactions).toHaveLength(3);
      expect(response.transactions[0].title).toBe('Transaction 1');
      expect(response.transactions[1].title).toBe('Transaction 2');
      expect(response.transactions[2].title).toBe('Transaction 3');
    });

    it('should exclude soft-deleted transactions', async () => {
      const request = createTestTransactionRequest();
      const created = await transactionsService.create(request);

      // Soft delete the transaction
      await transactionsService.remove(created.id);

      const response = await transactionsService.findAll();
      expect(response.transactions).toHaveLength(0);
    });
  });

  // ============================================================================
  // Tests: findOne()
  // ============================================================================

  describe('findOne()', () => {
    it('should return transaction by ID', async () => {
      const request = createTestTransactionRequest({ title: 'Find Me' });
      const created = await transactionsService.create(request);

      const response: GetBrokerageTransactionResponse =
        await transactionsService.findOne(created.id);

      expect(response.transaction).toBeDefined();
      expect(response.transaction.id).toBe(created.id);
      expect(response.transaction.title).toBe('Find Me');
    });

    it('should throw NotFoundException for non-existent ID', async () => {
      const fakeId = '550e8400-e29b-41d4-a716-446655440099';

      await expect(transactionsService.findOne(fakeId)).rejects.toThrow(
        NotFoundException,
      );
      await expect(transactionsService.findOne(fakeId)).rejects.toThrow(
        `Brokerage transaction with ID ${fakeId} not found`,
      );
    });

    it('should throw NotFoundException for soft-deleted transaction', async () => {
      const request = createTestTransactionRequest();
      const created = await transactionsService.create(request);

      await transactionsService.remove(created.id);

      await expect(transactionsService.findOne(created.id)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // ============================================================================
  // Tests: update()
  // ============================================================================

  describe('update()', () => {
    it('should update transaction title', async () => {
      const request = createTestTransactionRequest({ title: 'Original Title' });
      const created = await transactionsService.create(request);

      const updateRequest = new UpdateBrokerageTransactionRequest();
      updateRequest.title = 'Updated Title';
      await transactionsService.update(created.id, updateRequest);

      const updated = await transactionRepository.findOne({
        where: { id: created.id },
      });
      expect(updated!.title).toBe('Updated Title');
    });

    it('should update transaction status', async () => {
      const request = createTestTransactionRequest({
        status: TransactionStatus.PENDING,
      });
      const created = await transactionsService.create(request);

      const updateRequest = new UpdateBrokerageTransactionRequest();
      updateRequest.status = TransactionStatus.ACTIVE;
      await transactionsService.update(created.id, updateRequest);

      const updated = await transactionRepository.findOne({
        where: { id: created.id },
      });
      expect(updated!.status).toBe(TransactionStatus.ACTIVE);
    });

    it('should update only provided fields (partial update)', async () => {
      const request = createTestTransactionRequest({
        title: 'Original Title',
        city: 'Original City',
        state: 'KS',
      });
      const created = await transactionsService.create(request);

      const updateRequest = new UpdateBrokerageTransactionRequest();
      updateRequest.city = 'Updated City';
      await transactionsService.update(created.id, updateRequest);

      const updated = await transactionRepository.findOne({
        where: { id: created.id },
      });
      expect(updated!.title).toBe('Original Title'); // Unchanged
      expect(updated!.city).toBe('Updated City'); // Updated
      expect(updated!.state).toBe('KS'); // Unchanged
    });

    it('should update boolean flags (isActive, isUnderContract)', async () => {
      const request = createTestTransactionRequest({
        isActive: true,
        isUnderContract: false,
      });
      const created = await transactionsService.create(request);

      const updateRequest = new UpdateBrokerageTransactionRequest();
      updateRequest.isActive = false;
      updateRequest.isUnderContract = true;
      await transactionsService.update(created.id, updateRequest);

      const updated = await transactionRepository.findOne({
        where: { id: created.id },
      });
      expect(updated!.isActive).toBe(false);
      expect(updated!.isUnderContract).toBe(true);
    });

    it('should throw NotFoundException when updating non-existent transaction', async () => {
      const fakeId = '550e8400-e29b-41d4-a716-446655440099';
      const updateRequest = new UpdateBrokerageTransactionRequest();
      updateRequest.title = 'New Title';

      await expect(
        transactionsService.update(fakeId, updateRequest),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // ============================================================================
  // Tests: remove()
  // ============================================================================

  describe('remove()', () => {
    it('should soft-delete transaction (sets deletedAt and deleted flag)', async () => {
      const request = createTestTransactionRequest();
      const created = await transactionsService.create(request);

      await transactionsService.remove(created.id);

      const deleted = await transactionRepository.findOne({
        where: { id: created.id },
        withDeleted: true,
      });
      expect(deleted!.deleted).toBe(true);
      expect(deleted!.deletedAt).toBeDefined();
      expect(deleted!.deletedAt).toBeInstanceOf(Date);
    });

    it('should preserve transaction data after soft delete', async () => {
      const request = createTestTransactionRequest({ title: 'To Be Deleted' });
      const created = await transactionsService.create(request);

      await transactionsService.remove(created.id);

      const deleted = await transactionRepository.findOne({
        where: { id: created.id },
        withDeleted: true,
      });
      expect(deleted!.title).toBe('To Be Deleted');
      expect(deleted!.city).toBe(request.city);
    });

    it('should throw NotFoundException when deleting non-existent transaction', async () => {
      const fakeId = '550e8400-e29b-41d4-a716-446655440099';

      await expect(transactionsService.remove(fakeId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException when deleting already-deleted transaction', async () => {
      const request = createTestTransactionRequest();
      const created = await transactionsService.create(request);

      await transactionsService.remove(created.id);

      await expect(transactionsService.remove(created.id)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // ============================================================================
  // Tests: Error Handling & Edge Cases
  // ============================================================================

  describe('Error Handling & Edge Cases', () => {
    it('should handle multiple transactions for same address', async () => {
      const baseRequest = createTestTransactionRequest({
        city: 'Wichita',
        state: 'KS',
      });

      await transactionsService.create(baseRequest);
      await transactionsService.create(baseRequest);

      const response = await transactionsService.findAll();
      expect(response.transactions).toHaveLength(2);
    });

    it('should create transaction with all PropertyType enum values', async () => {
      const propertyTypes = Object.values(PropertyType);

      for (const propertyType of propertyTypes) {
        const request = createTestTransactionRequest({ propertyType });
        const created = await transactionsService.create(request);
        const found = await transactionsService.findOne(created.id);
        expect(found.transaction.propertyType).toBe(propertyType);
      }
    });
  });
});
