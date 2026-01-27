import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import {
  PostgreSqlContainer,
  StartedPostgreSqlContainer,
} from '@testcontainers/postgresql';
import { SnakeNamingStrategy } from 'typeorm-naming-strategies';
import * as bcrypt from 'bcryptjs';
import { NotFoundException, UnauthorizedException } from '@nestjs/common';
import { loggerProvider, LoggerService } from '@hsoa/hsoa-library-logging';

import { UsersService } from './users.service';
import { AuthUserEntity } from './entities/user.entity';
import { UserProfileEntity } from './entities/user-profile.entity';
import {
  CreateUserRequest,
  UpdateUserRequest,
  CreateUserResponse,
  GetUsersResponse,
  GetUserResponse,
} from '@hsoa/hsoa-api-auth';
import { ConfigService } from '@hsoa/hsoa-library-config';

describe('UsersService Integration Tests', () => {
  let postgresContainer: StartedPostgreSqlContainer;
  let dataSource: DataSource;
  let usersService: UsersService;
  let userRepository: Repository<AuthUserEntity>;
  let module: TestingModule;

  // Mocked so we can use loggerProvider
  let mockConfigService: Pick<
    jest.Mocked<ConfigService>,
    'getEnvironment' | 'getLoggingConfig'
  >;

  // Increase timeout for integration tests
  jest.setTimeout(60000);

  // ============================================================================
  // Setup & Teardown
  // ============================================================================

  beforeAll(async () => {
    mockConfigService = {
      getEnvironment: jest.fn().mockReturnValue('test'),
      getLoggingConfig: jest.fn().mockReturnValue({
        appName: 'test-users-service',
        logLevel: 'debug',
      }),
    };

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
      schema: 'auth',
      entities: [AuthUserEntity, UserProfileEntity],
      namingStrategy: new SnakeNamingStrategy(),
      migrations: [`${__dirname}/../../db/migrations/*.{ts,js}`],
      synchronize: false,
      logging: false,
    });

    // Initialize DataSource
    await dataSource.initialize();

    // Create auth schema
    await dataSource.query('CREATE SCHEMA IF NOT EXISTS auth;');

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
          schema: 'auth',
          entities: [AuthUserEntity, UserProfileEntity],
          namingStrategy: new SnakeNamingStrategy(),
          synchronize: false,
          logging: false,
        }),
        TypeOrmModule.forFeature([AuthUserEntity, UserProfileEntity]),
      ],
      providers: [
        UsersService,
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
        loggerProvider,
        LoggerService,
      ],
    }).compile();

    usersService = module.get<UsersService>(UsersService);
    userRepository = module.get<Repository<AuthUserEntity>>(
      'AuthUserEntityRepository',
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
    // Clear database before each test
    await clearDatabase();
  });

  // ============================================================================
  // Helper Functions
  // ============================================================================

  async function clearDatabase(): Promise<void> {
    await dataSource.query(
      'TRUNCATE TABLE auth.auth_users RESTART IDENTITY CASCADE;',
    );
  }

  function createTestUserRequest(
    overrides?: Partial<CreateUserRequest>,
  ): CreateUserRequest {
    const request = new CreateUserRequest();
    request.provider = overrides?.provider ?? 'local';
    request.username = overrides?.username ?? `testuser_${Date.now()}`;
    request.password = overrides?.password ?? 'SecurePass123!';
    request.firstName = overrides?.firstName ?? 'John';
    request.middleName = overrides?.middleName;
    request.lastName = overrides?.lastName ?? 'Doe';
    request.displayName = overrides?.displayName;
    request.email = overrides?.email ?? `test_${Date.now()}@example.com`;
    request.phone = overrides?.phone ?? '555-1234';
    request.sourceSystem = overrides?.sourceSystem ?? 'internal';
    request.verified = overrides?.verified;
    request.enabled = overrides?.enabled;
    return request;
  }

  async function createTestUser(
    overrides?: Partial<CreateUserRequest>,
  ): Promise<CreateUserResponse> {
    const request = createTestUserRequest(overrides);
    return await usersService.create(request);
  }

  async function getUserFromDatabase(
    id: string,
  ): Promise<AuthUserEntity | null> {
    return await userRepository.findOne({ where: { id }, withDeleted: true });
  }

  // ============================================================================
  // CREATE Tests
  // ============================================================================

  describe('create()', () => {
    it('should create a new user with all required fields', async () => {
      // Given
      const request = createTestUserRequest({
        username: 'johndoe',
        password: 'SecurePass123!',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
      });

      // When
      const response = await usersService.create(request);

      // Then
      expect(response).toBeDefined();
      expect(response.id).toBeDefined();
      expect(typeof response.id).toBe('string');

      // Verify user exists in database
      const userInDb = await getUserFromDatabase(response.id);
      expect(userInDb).toBeDefined();
      expect(userInDb!.username).toBe('johndoe');
      expect(userInDb!.firstName).toBe('John');
      expect(userInDb!.lastName).toBe('Doe');
      expect(userInDb!.email).toBe('john.doe@example.com');

      // Verify password is hashed (not plaintext)
      expect(userInDb!.password).not.toBe('SecurePass123!');
      const passwordMatches = await bcrypt.compare(
        'SecurePass123!',
        userInDb!.password,
      );
      expect(passwordMatches).toBe(true);

      // Verify default values
      expect(userInDb!.verified).toBe(false);
      expect(userInDb!.enabled).toBe(true);
      expect(userInDb!.deleted).toBe(false);

      // Verify audit fields
      expect(userInDb!.createdAt).toBeDefined();
      expect(userInDb!.updatedAt).toBeDefined();
    });

    it('should create user with optional fields (middleName, displayName)', async () => {
      // Given
      const request = createTestUserRequest({
        middleName: 'M',
        displayName: 'Johnny',
      });

      // When
      const response = await usersService.create(request);

      // Then
      const userInDb = await getUserFromDatabase(response.id);
      expect(userInDb!.middleName).toBe('M');
      expect(userInDb!.displayName).toBe('Johnny');
    });

    it('should enforce unique username constraint', async () => {
      // Given
      const request1 = createTestUserRequest({
        username: 'uniqueuser',
        email: 'user1@example.com',
      });
      const request2 = createTestUserRequest({
        username: 'uniqueuser',
        email: 'user2@example.com',
      });

      // When
      await usersService.create(request1);

      // Then
      await expect(usersService.create(request2)).rejects.toThrow();
    });

    it('should enforce unique email constraint', async () => {
      // Given
      const request1 = createTestUserRequest({
        username: 'user1',
        email: 'same@example.com',
      });
      const request2 = createTestUserRequest({
        username: 'user2',
        email: 'same@example.com',
      });

      // When
      await usersService.create(request1);

      // Then
      await expect(usersService.create(request2)).rejects.toThrow();
    });
  });

  // ============================================================================
  // READ Tests - findAll()
  // ============================================================================

  describe('findAll()', () => {
    it('should return empty array when no users exist', async () => {
      // When
      const response: GetUsersResponse = await usersService.findAll();

      // Then
      expect(response).toBeDefined();
      expect(response.users).toBeDefined();
      expect(response.users).toEqual([]);
    });

    it('should return all users (excludes passwords)', async () => {
      // Given - Create 3 users
      await createTestUser({ username: 'user1', email: 'user1@example.com' });
      await createTestUser({ username: 'user2', email: 'user2@example.com' });
      await createTestUser({ username: 'user3', email: 'user3@example.com' });

      // When
      const response: GetUsersResponse = await usersService.findAll();

      // Then
      expect(response.users).toHaveLength(3);
      response.users.forEach((user) => {
        expect(user.username).toBeDefined();
        expect(user.firstName).toBeDefined();
        // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
        expect((user as any).password).toBeUndefined(); // Password should be excluded
      });
    });

    it('should exclude soft-deleted users', async () => {
      // Given - Create 3 users and soft-delete 1
      const user1 = await createTestUser({
        username: 'user1',
        email: 'user1@example.com',
      });
      await createTestUser({ username: 'user2', email: 'user2@example.com' });
      await createTestUser({ username: 'user3', email: 'user3@example.com' });

      await usersService.remove(user1.id);

      // When
      const response: GetUsersResponse = await usersService.findAll();

      // Then
      expect(response.users).toHaveLength(2);
      expect(
        response.users.find((u) => u.username === 'user1'),
      ).toBeUndefined();
    });
  });

  // ============================================================================
  // READ Tests - findOne()
  // ============================================================================

  describe('findOne()', () => {
    it('should return user by ID (excludes password)', async () => {
      // Given
      const created = await createTestUser({
        username: 'findmeuser',
        email: 'findme@example.com',
        firstName: 'Find',
        lastName: 'Me',
      });

      // When
      const response: GetUserResponse = await usersService.findOne(created.id);

      // Then
      expect(response).toBeDefined();
      expect(response.user).toBeDefined();
      expect(response.user.id).toBe(created.id);
      expect(response.user.username).toBe('findmeuser');
      expect(response.user.firstName).toBe('Find');
      expect(response.user.lastName).toBe('Me');
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      expect((response.user as any).password).toBeUndefined(); // Password excluded
    });

    it('should throw NotFoundException for non-existent ID', async () => {
      // Given
      const nonExistentId = '00000000-0000-0000-0000-000000000000';

      // When & Then
      await expect(usersService.findOne(nonExistentId)).rejects.toThrow(
        NotFoundException,
      );
      await expect(usersService.findOne(nonExistentId)).rejects.toThrow(
        `User with ID ${nonExistentId} not found`,
      );
    });

    it('should throw NotFoundException for soft-deleted user', async () => {
      // Given
      const created = await createTestUser();
      await usersService.remove(created.id);

      // When & Then
      await expect(usersService.findOne(created.id)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // ============================================================================
  // UPDATE Tests
  // ============================================================================

  describe('update()', () => {
    it("should update user's firstName and lastName", async () => {
      // Given
      const created = await createTestUser({
        firstName: 'John',
        lastName: 'Doe',
      });

      const updateRequest = new UpdateUserRequest();
      updateRequest.firstName = 'Jane';
      updateRequest.lastName = 'Smith';

      // When
      await usersService.update(created.id, updateRequest);

      // Then
      const response = await usersService.findOne(created.id);
      expect(response.user.firstName).toBe('Jane');
      expect(response.user.lastName).toBe('Smith');
    });

    it('should update password and re-hash it', async () => {
      // Given
      const created = await createTestUser({ password: 'OldPassword123!' });

      // Get original password hash
      const userBeforeUpdate = await getUserFromDatabase(created.id);
      const originalPasswordHash = userBeforeUpdate!.password;

      const updateRequest = new UpdateUserRequest();
      updateRequest.password = 'NewSecurePass456!';

      // When
      await usersService.update(created.id, updateRequest);

      // Then
      const userAfterUpdate = await getUserFromDatabase(created.id);
      expect(userAfterUpdate!.password).not.toBe(originalPasswordHash);
      expect(userAfterUpdate!.password).not.toBe('NewSecurePass456!');

      // New password validates
      const newPasswordMatches = await bcrypt.compare(
        'NewSecurePass456!',
        userAfterUpdate!.password,
      );
      expect(newPasswordMatches).toBe(true);

      // Old password no longer validates
      const oldPasswordMatches = await bcrypt.compare(
        'OldPassword123!',
        userAfterUpdate!.password,
      );
      expect(oldPasswordMatches).toBe(false);
    });

    it('should update only provided fields (partial update)', async () => {
      // Given
      const created = await createTestUser({
        username: 'originaluser',
        email: 'original@example.com',
        firstName: 'Original',
        lastName: 'Name',
      });

      const updateRequest = new UpdateUserRequest();
      updateRequest.email = 'newemail@example.com';

      // When
      await usersService.update(created.id, updateRequest);

      // Then
      const response = await usersService.findOne(created.id);
      expect(response.user.email).toBe('newemail@example.com');
      expect(response.user.username).toBe('originaluser'); // Unchanged
      expect(response.user.firstName).toBe('Original'); // Unchanged
      expect(response.user.lastName).toBe('Name'); // Unchanged
    });

    it('should update optional fields to new values', async () => {
      // Given
      const created = await createTestUser({
        middleName: undefined,
        displayName: undefined,
      });

      const updateRequest = new UpdateUserRequest();
      updateRequest.middleName = 'Alexander';
      updateRequest.displayName = 'Alex';

      // When
      await usersService.update(created.id, updateRequest);

      // Then
      const userInDb = await getUserFromDatabase(created.id);
      expect(userInDb!.middleName).toBe('Alexander');
      expect(userInDb!.displayName).toBe('Alex');
    });

    it('should update boolean flags (verified, enabled)', async () => {
      // Given
      const created = await createTestUser({
        verified: false,
        enabled: true,
      });

      const updateRequest = new UpdateUserRequest();
      updateRequest.verified = true;
      updateRequest.enabled = false;

      // When
      await usersService.update(created.id, updateRequest);

      // Then
      const userInDb = await getUserFromDatabase(created.id);
      expect(userInDb!.verified).toBe(true);
      expect(userInDb!.enabled).toBe(false);
    });

    it('should throw NotFoundException when updating non-existent user', async () => {
      // Given
      const nonExistentId = '00000000-0000-0000-0000-000000000000';
      const updateRequest = new UpdateUserRequest();
      updateRequest.firstName = 'NewName';

      // When & Then
      await expect(
        usersService.update(nonExistentId, updateRequest),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // ============================================================================
  // DELETE Tests
  // ============================================================================

  describe('remove()', () => {
    it('should soft-delete user (sets deletedAt and deleted flag)', async () => {
      // Given
      const created = await createTestUser();

      // When
      await usersService.remove(created.id);

      // Then
      const userInDb = await getUserFromDatabase(created.id);
      expect(userInDb).toBeDefined();
      expect(userInDb!.deleted).toBe(true);
      expect(userInDb!.deletedAt).not.toBeNull();
      expect(userInDb!.deletedAt).toBeInstanceOf(Date);

      // User no longer returned by findAll
      const allUsers = await usersService.findAll();
      expect(allUsers.users.find((u) => u.id === created.id)).toBeUndefined();

      // findOne throws NotFoundException
      await expect(usersService.findOne(created.id)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should preserve user data after soft delete', async () => {
      // Given
      const created = await createTestUser({
        username: 'preserveme',
        firstName: 'Preserve',
        lastName: 'Me',
        email: 'preserve@example.com',
      });

      // When
      await usersService.remove(created.id);

      // Then
      const userInDb = await getUserFromDatabase(created.id);
      expect(userInDb!.username).toBe('preserveme');
      expect(userInDb!.firstName).toBe('Preserve');
      expect(userInDb!.lastName).toBe('Me');
      expect(userInDb!.email).toBe('preserve@example.com');
      // Only deleted and deletedAt changed
      expect(userInDb!.deleted).toBe(true);
      expect(userInDb!.deletedAt).not.toBeNull();
    });

    it('should throw NotFoundException when deleting non-existent user', async () => {
      // Given
      const nonExistentId = '00000000-0000-0000-0000-000000000000';

      // When & Then
      await expect(usersService.remove(nonExistentId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException when deleting already-deleted user', async () => {
      // Given
      const created = await createTestUser();
      await usersService.remove(created.id);

      // When & Then
      await expect(usersService.remove(created.id)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // ============================================================================
  // Error Handling & Edge Cases
  // ============================================================================

  describe('Error Handling & Edge Cases', () => {
    it('should handle concurrent creates with same username (one should fail)', async () => {
      // Given
      const request1 = createTestUserRequest({
        username: 'concurrent',
        email: 'user1@example.com',
      });
      const request2 = createTestUserRequest({
        username: 'concurrent',
        email: 'user2@example.com',
      });

      // When
      const results = await Promise.allSettled([
        usersService.create(request1),
        usersService.create(request2),
      ]);

      // Then
      const fulfilled = results.filter((r) => r.status === 'fulfilled');
      const rejected = results.filter((r) => r.status === 'rejected');

      expect(fulfilled).toHaveLength(1);
      expect(rejected).toHaveLength(1);
    });

    it('should create users with special characters in names', async () => {
      // Given
      const request = createTestUserRequest({
        firstName: "O'Brien",
        lastName: 'van der Berg',
        displayName: 'Ñoño',
      });

      // When
      const response = await usersService.create(request);

      // Then
      const user = await usersService.findOne(response.id);
      expect(user.user.firstName).toBe("O'Brien");
      expect(user.user.lastName).toBe('van der Berg');
      expect(user.user.displayName).toBe('Ñoño');
    });
  });

  // ============================================================================
  // findOrProvisionBySub() - Disabled Users
  // ============================================================================

  describe('findOrProvisionBySub() - disabled users', () => {
    it('should throw UnauthorizedException when user with sub is disabled', async () => {
      // Given - Create a disabled user with a sub
      const created = await createTestUser({
        enabled: false,
      });

      // Update to add a sub (simulating an already-linked Cognito user)
      await dataSource.query(
        'UPDATE auth.auth_users SET sub = $1 WHERE id = $2',
        ['cognito-sub-disabled', created.id],
      );

      // When & Then
      await expect(
        usersService.findOrProvisionBySub(
          'cognito-sub-disabled',
          'test@example.com',
          'cognito',
        ),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException when user found by email is disabled', async () => {
      // Given - Create a disabled user without a sub (created by agent, not yet authenticated)
      await createTestUser({
        email: 'disabled@example.com',
        enabled: false,
      });

      // When & Then - Try to authenticate/link identity
      await expect(
        usersService.findOrProvisionBySub(
          'new-cognito-sub',
          'disabled@example.com',
          'cognito',
        ),
      ).rejects.toThrow(UnauthorizedException);
    });
  });
});
