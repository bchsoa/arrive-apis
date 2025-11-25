import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import {
  PostgreSqlContainer,
  StartedPostgreSqlContainer,
} from '@testcontainers/postgresql';
import { SnakeNamingStrategy } from 'typeorm-naming-strategies';
import { NotFoundException } from '@nestjs/common';

import { PartiesService } from './parties.service';
import { PartyEntity } from './entities/party.entity';
import {
  CreatePartyRequest,
  UpdatePartyRequest,
  CreatePartyResponse,
  GetPartiesResponse,
  GetPartyResponse,
  PartyType,
} from '@hsoa/hsoa-api-brokerage';

describe('PartiesService Integration Tests', () => {
  let postgresContainer: StartedPostgreSqlContainer;
  let dataSource: DataSource;
  let partiesService: PartiesService;
  let partyRepository: Repository<PartyEntity>;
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

    // Set search path to brokerage schema
    await dataSource.query('SET search_path TO brokerage, public;');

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
        TypeOrmModule.forFeature([PartyEntity]),
      ],
      providers: [PartiesService],
    }).compile();

    partiesService = module.get<PartiesService>(PartiesService);
    partyRepository = module.get<Repository<PartyEntity>>(
      'PartyEntityRepository',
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
      'TRUNCATE TABLE brokerage.parties RESTART IDENTITY CASCADE;',
    );
  }

  function createTestPartyRequest(
    overrides?: Partial<CreatePartyRequest>,
  ): CreatePartyRequest {
    const request = new CreatePartyRequest();
    request.userId = overrides?.userId ?? `user_${Date.now()}_${Math.random()}`;
    request.partyType = overrides?.partyType ?? PartyType.BUYER;
    request.verified = overrides?.verified;
    request.enabled = overrides?.enabled;
    request.brokerageTransactionId = overrides?.brokerageTransactionId;
    return request;
  }

  async function createTestParty(
    overrides?: Partial<CreatePartyRequest>,
  ): Promise<CreatePartyResponse> {
    const request = createTestPartyRequest(overrides);
    return await partiesService.create(request);
  }

  async function getPartyFromDatabase(id: string): Promise<PartyEntity | null> {
    return await partyRepository.findOne({ where: { id }, withDeleted: true });
  }

  // ============================================================================
  // CREATE Tests
  // ============================================================================

  describe('create()', () => {
    it('should create a new party with all required fields', async () => {
      // Given
      const request = createTestPartyRequest({
        userId: 'user123',
        partyType: PartyType.SELLER,
      });

      // When
      const response = await partiesService.create(request);

      // Then
      expect(response).toBeDefined();
      expect(response.id).toBeDefined();
      expect(typeof response.id).toBe('string');

      // Verify party exists in database
      const partyInDb = await getPartyFromDatabase(response.id);
      expect(partyInDb).toBeDefined();
      expect(partyInDb!.userId).toBe('user123');
      expect(partyInDb!.partyType).toBe(PartyType.SELLER);

      // Verify default values
      expect(partyInDb!.verified).toBe(true);
      expect(partyInDb!.enabled).toBe(true);
      expect(partyInDb!.deleted).toBe(false);

      // Verify audit fields
      expect(partyInDb!.createdBy).toBe('system');
      expect(partyInDb!.createdAt).toBeDefined();
      expect(partyInDb!.updatedAt).toBeDefined();
    });

    it('should create party with optional fields (verified, enabled)', async () => {
      // Given
      const request = createTestPartyRequest({
        verified: false,
        enabled: false,
      });

      // When
      const response = await partiesService.create(request);

      // Then
      const partyInDb = await getPartyFromDatabase(response.id);
      expect(partyInDb!.verified).toBe(false);
      expect(partyInDb!.enabled).toBe(false);
    });

    it('should create parties with different party types', async () => {
      // Given & When
      const buyer = await createTestParty({ partyType: PartyType.BUYER });
      const seller = await createTestParty({ partyType: PartyType.SELLER });
      const buyerAgent = await createTestParty({
        partyType: PartyType.BUYER_AGENT,
      });
      const sellerAgent = await createTestParty({
        partyType: PartyType.SELLER_AGENT,
      });

      // Then
      const buyerInDb = await getPartyFromDatabase(buyer.id);
      const sellerInDb = await getPartyFromDatabase(seller.id);
      const buyerAgentInDb = await getPartyFromDatabase(buyerAgent.id);
      const sellerAgentInDb = await getPartyFromDatabase(sellerAgent.id);

      expect(buyerInDb!.partyType).toBe(PartyType.BUYER);
      expect(sellerInDb!.partyType).toBe(PartyType.SELLER);
      expect(buyerAgentInDb!.partyType).toBe(PartyType.BUYER_AGENT);
      expect(sellerAgentInDb!.partyType).toBe(PartyType.SELLER_AGENT);
    });
  });

  // ============================================================================
  // READ Tests - findAll()
  // ============================================================================

  describe('findAll()', () => {
    it('should return empty array when no parties exist', async () => {
      // When
      const response: GetPartiesResponse = await partiesService.findAll();

      // Then
      expect(response).toBeDefined();
      expect(response.parties).toBeDefined();
      expect(response.parties).toEqual([]);
    });

    it('should return all parties', async () => {
      // Given - Create 3 parties
      await createTestParty({ userId: 'user1', partyType: PartyType.BUYER });
      await createTestParty({
        userId: 'user2',
        partyType: PartyType.SELLER,
      });
      await createTestParty({
        userId: 'user3',
        partyType: PartyType.BUYER_AGENT,
      });

      // When
      const response: GetPartiesResponse = await partiesService.findAll();

      // Then
      expect(response.parties).toHaveLength(3);
      response.parties.forEach((party) => {
        expect(party.userId).toBeDefined();
        expect(party.partyType).toBeDefined();
        expect(party.id).toBeDefined();
      });
    });

    it('should exclude soft-deleted parties', async () => {
      // Given - Create 3 parties and soft-delete 1
      const party1 = await createTestParty({
        userId: 'user1',
        partyType: PartyType.BUYER,
      });
      await createTestParty({ userId: 'user2', partyType: PartyType.SELLER });
      await createTestParty({
        userId: 'user3',
        partyType: PartyType.BUYER_AGENT,
      });

      await partiesService.remove(party1.id);

      // When
      const response: GetPartiesResponse = await partiesService.findAll();

      // Then
      expect(response.parties).toHaveLength(2);
      expect(
        response.parties.find((p) => p.userId === 'user1'),
      ).toBeUndefined();
    });
  });

  // ============================================================================
  // READ Tests - findOne()
  // ============================================================================

  describe('findOne()', () => {
    it('should return party by ID', async () => {
      // Given
      const created = await createTestParty({
        userId: 'findMeUser',
        partyType: PartyType.BROKER,
      });

      // When
      const response: GetPartyResponse = await partiesService.findOne(
        created.id,
      );

      // Then
      expect(response).toBeDefined();
      expect(response.party).toBeDefined();
      expect(response.party.id).toBe(created.id);
      expect(response.party.userId).toBe('findMeUser');
      expect(response.party.partyType).toBe(PartyType.BROKER);
    });

    it('should throw NotFoundException for non-existent ID', async () => {
      // Given
      const nonExistentId = '00000000-0000-0000-0000-000000000000';

      // When & Then
      await expect(partiesService.findOne(nonExistentId)).rejects.toThrow(
        NotFoundException,
      );
      await expect(partiesService.findOne(nonExistentId)).rejects.toThrow(
        `Party with ID ${nonExistentId} not found`,
      );
    });

    it('should throw NotFoundException for soft-deleted party', async () => {
      // Given
      const created = await createTestParty();
      await partiesService.remove(created.id);

      // When & Then
      await expect(partiesService.findOne(created.id)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // ============================================================================
  // UPDATE Tests
  // ============================================================================

  describe('update()', () => {
    it('should update party userId', async () => {
      // Given
      const created = await createTestParty({
        userId: 'oldUser',
      });

      const updateRequest = new UpdatePartyRequest();
      updateRequest.userId = 'newUser';

      // When
      await partiesService.update(created.id, updateRequest);

      // Then
      const response = await partiesService.findOne(created.id);
      expect(response.party.userId).toBe('newUser');
    });

    it('should update party type', async () => {
      // Given
      const created = await createTestParty({
        partyType: PartyType.BUYER,
      });

      const updateRequest = new UpdatePartyRequest();
      updateRequest.partyType = PartyType.SELLER;

      // When
      await partiesService.update(created.id, updateRequest);

      // Then
      const response = await partiesService.findOne(created.id);
      expect(response.party.partyType).toBe(PartyType.SELLER);
    });

    it('should update only provided fields (partial update)', async () => {
      // Given
      const created = await createTestParty({
        userId: 'originalUser',
        partyType: PartyType.BUYER,
        verified: true,
        enabled: true,
      });

      const updateRequest = new UpdatePartyRequest();
      updateRequest.verified = false;

      // When
      await partiesService.update(created.id, updateRequest);

      // Then
      const response = await partiesService.findOne(created.id);
      expect(response.party.verified).toBe(false);
      expect(response.party.userId).toBe('originalUser'); // Unchanged
      expect(response.party.partyType).toBe(PartyType.BUYER); // Unchanged
      expect(response.party.enabled).toBe(true); // Unchanged
    });

    it('should update boolean flags (verified, enabled)', async () => {
      // Given
      const created = await createTestParty({
        verified: true,
        enabled: true,
      });

      const updateRequest = new UpdatePartyRequest();
      updateRequest.verified = false;
      updateRequest.enabled = false;

      // When
      await partiesService.update(created.id, updateRequest);

      // Then
      const partyInDb = await getPartyFromDatabase(created.id);
      expect(partyInDb!.verified).toBe(false);
      expect(partyInDb!.enabled).toBe(false);
    });

    it('should throw NotFoundException when updating non-existent party', async () => {
      // Given
      const nonExistentId = '00000000-0000-0000-0000-000000000000';
      const updateRequest = new UpdatePartyRequest();
      updateRequest.userId = 'newUser';

      // When & Then
      await expect(
        partiesService.update(nonExistentId, updateRequest),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // ============================================================================
  // DELETE Tests
  // ============================================================================

  describe('remove()', () => {
    it('should soft-delete party (sets deletedAt and deleted flag)', async () => {
      // Given
      const created = await createTestParty();

      // When
      await partiesService.remove(created.id);

      // Then
      const partyInDb = await getPartyFromDatabase(created.id);
      expect(partyInDb).toBeDefined();
      expect(partyInDb!.deleted).toBe(true);
      expect(partyInDb!.deletedAt).not.toBeNull();
      expect(partyInDb!.deletedAt).toBeInstanceOf(Date);

      // Party no longer returned by findAll
      const allParties = await partiesService.findAll();
      expect(
        allParties.parties.find((p) => p.id === created.id),
      ).toBeUndefined();

      // findOne throws NotFoundException
      await expect(partiesService.findOne(created.id)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should preserve party data after soft delete', async () => {
      // Given
      const created = await createTestParty({
        userId: 'preserveMe',
        partyType: PartyType.ATTORNEY,
      });

      // When
      await partiesService.remove(created.id);

      // Then
      const partyInDb = await getPartyFromDatabase(created.id);
      expect(partyInDb!.userId).toBe('preserveMe');
      expect(partyInDb!.partyType).toBe(PartyType.ATTORNEY);
      // Only deleted and deletedAt changed
      expect(partyInDb!.deleted).toBe(true);
      expect(partyInDb!.deletedAt).not.toBeNull();
    });

    it('should throw NotFoundException when deleting non-existent party', async () => {
      // Given
      const nonExistentId = '00000000-0000-0000-0000-000000000000';

      // When & Then
      await expect(partiesService.remove(nonExistentId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException when deleting already-deleted party', async () => {
      // Given
      const created = await createTestParty();
      await partiesService.remove(created.id);

      // When & Then
      await expect(partiesService.remove(created.id)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // ============================================================================
  // Error Handling & Edge Cases
  // ============================================================================

  describe('Error Handling & Edge Cases', () => {
    it('should handle multiple parties for same user', async () => {
      // Given
      const request1 = createTestPartyRequest({
        userId: 'sameUser',
        partyType: PartyType.BUYER,
      });
      const request2 = createTestPartyRequest({
        userId: 'sameUser',
        partyType: PartyType.SELLER,
      });

      // When
      const party1 = await partiesService.create(request1);
      const party2 = await partiesService.create(request2);

      // Then - Both should succeed (same user can have different roles)
      expect(party1.id).toBeDefined();
      expect(party2.id).toBeDefined();
      expect(party1.id).not.toBe(party2.id);

      const allParties = await partiesService.findAll();
      const userParties = allParties.parties.filter(
        (p) => p.userId === 'sameUser',
      );
      expect(userParties).toHaveLength(2);
    });

    it('should create party with all PartyType enum values', async () => {
      // Given & When
      const partyTypes = [
        PartyType.BUYER,
        PartyType.SELLER,
        PartyType.BUYER_AGENT,
        PartyType.SELLER_AGENT,
        PartyType.BROKER,
        PartyType.ATTORNEY,
        PartyType.TITLE_COMPANY,
        PartyType.LENDER,
      ];

      for (const type of partyTypes) {
        const party = await createTestParty({ partyType: type });
        const found = await partiesService.findOne(party.id);
        expect(found.party.partyType).toBe(type);
      }

      // Then
      const allParties = await partiesService.findAll();
      expect(allParties.parties).toHaveLength(partyTypes.length);
    });
  });
});
