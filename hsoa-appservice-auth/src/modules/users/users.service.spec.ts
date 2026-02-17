import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UnauthorizedException } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { UsersService } from './users.service';
import { AuthUserEntity } from './entities/user.entity';
import { UserProfileEntity } from './entities/user-profile.entity';
import { loggerProvider, LoggerService } from '@hsoa/hsoa-library-logging';
import { ConfigService } from '@hsoa/hsoa-library-config';
import { UserConverter } from './converters/user.converter';

// Mock repository type - less strict than jest.Mocked<Repository<T>>
type MockRepository = {
  findOne: jest.Mock;
  save: jest.Mock;
  find: jest.Mock;
};

type MockEntityManager = {
  save: jest.Mock<Promise<unknown>, [unknown, unknown?]>;
  findOne: jest.Mock<
    Promise<AuthUserEntity | null>,
    [typeof AuthUserEntity, unknown]
  >;
};

type MockDataSource = {
  transaction: jest.Mock<
    Promise<unknown>,
    [(manager: EntityManager) => Promise<unknown>]
  >;
};

describe('UsersService', () => {
  let service: UsersService;
  let userRepository: MockRepository;

  const mockUser: Partial<AuthUserEntity> = {
    id: 'user-123',
    sub: 'cognito-sub-123',
    email: 'test@example.com',
    firstName: 'Test',
    lastName: 'User',
    phone: '555-1234',
    provider: 'cognito',
    password: 'hashed',
    sourceSystem: 'arrive',
    verified: true,
    enabled: true,
    profile: {
      id: 'profile-123',
      address: '123 Main St',
    } as unknown as UserProfileEntity,
  };
  let mockConfigService: Pick<
    jest.Mocked<ConfigService>,
    'getEnvironment' | 'getLoggingConfig'
  >;
  let mockEntityManager: MockEntityManager;
  let mockDataSource: MockDataSource;

  beforeEach(async () => {
    // Mock config service
    mockConfigService = {
      getEnvironment: jest.fn().mockReturnValue('test'),
      getLoggingConfig: jest.fn().mockReturnValue({
        appName: 'test-user-service',
        logLevel: 'debug',
      }),
    };

    mockEntityManager = {
      save: jest
        .fn()
        .mockImplementation((entityType: unknown, entity?: unknown) => {
          // Handle both signatures: save(entity) and save(EntityType, entity)
          const actualEntity = entity || entityType;
          return Promise.resolve(actualEntity);
        }) as MockEntityManager['save'],
      findOne: jest
        .fn()
        .mockResolvedValue(null) as MockEntityManager['findOne'],
    };

    mockDataSource = {
      transaction: jest
        .fn()
        .mockImplementation(
          async (callback: (manager: EntityManager) => Promise<unknown>) => {
            return await callback(
              mockEntityManager as unknown as EntityManager,
            );
          },
        ) as MockDataSource['transaction'],
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
        loggerProvider,
        LoggerService,
        {
          provide: getRepositoryToken(AuthUserEntity),
          useValue: {
            findOne: jest.fn(),
            save: jest.fn(),
            find: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(UserProfileEntity),
          useValue: {
            save: jest.fn(),
          },
        },
        {
          provide: DataSource,
          useValue: mockDataSource,
        },
        {
          provide: UserConverter,
          useValue: {
            // eslint-disable-next-line @typescript-eslint/no-unsafe-return
            convertToModel: jest.fn().mockImplementation((entity) => entity),
            convertManyToModels: jest
              .fn()
              // eslint-disable-next-line @typescript-eslint/no-unsafe-return
              .mockImplementation((entities) => entities),
          },
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    userRepository = module.get(getRepositoryToken(AuthUserEntity));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('findOrProvisionBySub', () => {
    it('should return existing user when found by sub', async () => {
      userRepository.findOne.mockResolvedValue(mockUser);

      const result = await service.findOrProvisionBySub(
        'cognito-sub-123',
        'test@example.com',
        'cognito',
      );

      expect(result.user).toBeDefined();
      expect(result.user.sub).toBe('cognito-sub-123');
      expect(userRepository.findOne).toHaveBeenCalledWith({
        where: { sub: 'cognito-sub-123' },
        relations: ['profile'],
      });
      // Should not attempt to save or look up by email
      expect(userRepository.save).not.toHaveBeenCalled();
    });

    it('should link Cognito identity when user exists by email but has no sub', async () => {
      const userWithoutSub = { ...mockUser, sub: undefined };
      const userWithSub = { ...mockUser, sub: 'new-cognito-sub' };

      // First call (by sub) returns null, second call (by email) returns user without sub
      userRepository.findOne
        .mockResolvedValueOnce(null) // findOne by sub
        .mockResolvedValueOnce(userWithoutSub); // findOne by email

      userRepository.save.mockResolvedValue(userWithSub);

      const result = await service.findOrProvisionBySub(
        'new-cognito-sub',
        'test@example.com',
        'cognito',
      );

      expect(result.user).toBeDefined();
      // Should have updated the user with the new sub
      expect(userRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          sub: 'new-cognito-sub',
          provider: 'cognito',
          verified: true,
        }),
      );
    });

    it('should link Cognito identity when user exists by email and subs do not match', async () => {
      const userWithoutOldSub = {
        ...mockUser,
        sub: '01f56552-7041-4db1-b9f4-2ba646847108',
      };
      const userWithNewSub = {
        ...mockUser,
        sub: 'ccc49357-773f-4329-a272-592e84b172e6',
      };

      // First call (by sub) returns null, second call (by email) returns user with different sub
      userRepository.findOne
        .mockResolvedValueOnce(null) // findOne by sub
        .mockResolvedValueOnce(userWithoutOldSub); // findOne by email

      userRepository.save.mockResolvedValue(userWithNewSub);

      const result = await service.findOrProvisionBySub(
        userWithNewSub.sub,
        'test@example.com',
        'cognito',
      );

      expect(result.user).toBeDefined();
      // Should have updated the user with the new sub
      expect(userRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          sub: userWithNewSub.sub,
          provider: 'cognito',
          verified: true,
        }),
      );
    });

    it('should create new user when not found by sub or email', async () => {
      const newUser = {
        ...mockUser,
        id: 'new-user-id',
        sub: 'brand-new-sub',
        email: 'newuser@example.com',
        createdBy: 'system-jit',
      };

      // Neither sub nor email found outside transaction
      userRepository.findOne
        .mockResolvedValueOnce(null) // findOne by sub
        .mockResolvedValueOnce(null); // findOne by email

      // Inside transaction, entityManager.findOne returns the saved user
      // @ts-expect-error mockUser is a partial and that is ok
      mockEntityManager.findOne.mockResolvedValue(newUser);

      const result = await service.findOrProvisionBySub(
        'brand-new-sub',
        'newuser@example.com',
        'cognito',
      );

      expect(result.user).toBeDefined();
      // Verify transaction was used
      expect(mockDataSource.transaction).toHaveBeenCalled();
      // Verify entityManager.save was called for both user and profile
      expect(mockEntityManager.save).toHaveBeenCalledWith(
        expect.objectContaining({
          sub: 'brand-new-sub',
          email: 'newuser@example.com',
          createdBy: 'system-jit',
          provider: 'cognito',
          sourceSystem: 'arrive',
          verified: true,
          enabled: true,
        }),
      );
      // Verify profile was also saved within the transaction
      expect(mockEntityManager.save).toHaveBeenCalledWith(
        expect.objectContaining({
          createdBy: 'system-jit',
        }),
      );
    });

    it('should use default provider cognito when not specified', async () => {
      userRepository.findOne
        .mockResolvedValueOnce(null) // by sub
        .mockResolvedValueOnce(null); // by email

      // @ts-expect-error mockUser is a partial and that is ok
      mockEntityManager.findOne.mockResolvedValue(mockUser); // re-fetch in transaction

      await service.findOrProvisionBySub('new-sub', 'test@example.com');

      expect(mockEntityManager.save).toHaveBeenCalledWith(
        expect.objectContaining({
          provider: 'cognito',
        }),
      );
    });

    it('should throw UnauthorizedException when user found by sub is disabled', async () => {
      const disabledUser = { ...mockUser, enabled: false };
      userRepository.findOne.mockResolvedValue(disabledUser);

      await expect(
        service.findOrProvisionBySub(
          'cognito-sub-123',
          'test@example.com',
          'cognito',
        ),
      ).rejects.toThrow(UnauthorizedException);

      await expect(
        service.findOrProvisionBySub(
          'cognito-sub-123',
          'test@example.com',
          'cognito',
        ),
      ).rejects.toThrow('User account with email test@example.com is disabled');
    });

    it('should throw UnauthorizedException when user found by email is disabled', async () => {
      const disabledUser = { ...mockUser, sub: undefined, enabled: false };

      userRepository.findOne
        .mockResolvedValueOnce(null) // findOne by sub returns null
        .mockResolvedValueOnce(disabledUser); // findOne by email returns disabled user

      await expect(
        service.findOrProvisionBySub(
          'new-cognito-sub',
          'test@example.com',
          'cognito',
        ),
      ).rejects.toThrow(UnauthorizedException);
    });
  });
});
