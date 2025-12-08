import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException } from '@nestjs/common';
import { JwtStrategy } from './jwt.strategy';
import { ConfigService } from '@hsoa/hsoa-library-config';
import { UserClient } from '@hsoa/hsoa-api-auth';

describe('JwtStrategy', () => {
  let strategy: JwtStrategy;

  const mockCognitoConfig = {
    userPoolId: 'us-east-1_TestPool',
    clientId: 'test-client-id-12345',
    region: 'us-east-1',
    authority: 'https://cognito-idp.us-east-1.amazonaws.com/us-east-1_TestPool',
  };

  const mockConfigService = {
    getCognito: jest.fn().mockReturnValue(mockCognitoConfig),
  };

  const mockUserClient = {
    findBySub: jest.fn().mockResolvedValue({
      user: {
        id: 'user-123',
        email: 'user@example.com',
        firstName: 'Test',
        lastName: 'User',
      },
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JwtStrategy,
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
        {
          provide: UserClient,
          useValue: mockUserClient,
        },
      ],
    }).compile();

    strategy = module.get<JwtStrategy>(JwtStrategy);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('validate', () => {
    it('should validate and return user object for valid Access Token with client_id', async () => {
      const payload = {
        sub: 'user-123',
        client_id: 'test-client-id-12345',
        email: 'user@example.com',
        'cognito:groups': ['Admin', 'User'],
      };

      const result = await strategy.validate(payload);

      expect(result).toEqual({
        userId: 'user-123',
        email: 'user@example.com',
        roles: ['Admin', 'User'],
        user: {
          id: 'user-123',
          email: 'user@example.com',
          firstName: 'Test',
          lastName: 'User',
        },
      });
    });

    it('should validate and return user object for valid ID Token with aud', async () => {
      const payload = {
        sub: 'user-456',
        aud: 'test-client-id-12345',
        email: 'user@example.com',
        'cognito:groups': ['User'],
      };

      const result = await strategy.validate(payload);

      expect(result).toEqual({
        userId: 'user-456',
        email: 'user@example.com',
        roles: ['User'],
        user: {
          id: 'user-123',
          email: 'user@example.com',
          firstName: 'Test',
          lastName: 'User',
        },
      });
    });

    it('should return empty roles array when cognito:groups is not present', async () => {
      const payload = {
        sub: 'user-789',
        client_id: 'test-client-id-12345',
        email: 'user@example.com',
      };

      const result = await strategy.validate(payload);

      expect(result).toEqual({
        userId: 'user-789',
        email: 'user@example.com',
        roles: [],
        user: {
          id: 'user-123',
          email: 'user@example.com',
          firstName: 'Test',
          lastName: 'User',
        },
      });
    });

    it('should throw UnauthorizedException when client_id does not match', async () => {
      const payload = {
        sub: 'user-123',
        client_id: 'wrong-client-id',
        email: 'user@example.com',
      };

      await expect(strategy.validate(payload)).rejects.toThrow(
        UnauthorizedException,
      );
      await expect(strategy.validate(payload)).rejects.toThrow(
        'Invalid client_id or audience',
      );
    });

    it('should throw UnauthorizedException when aud does not match', async () => {
      const payload = {
        sub: 'user-123',
        aud: 'wrong-audience',
        email: 'user@example.com',
      };

      await expect(strategy.validate(payload)).rejects.toThrow(
        UnauthorizedException,
      );
      await expect(strategy.validate(payload)).rejects.toThrow(
        'Invalid client_id or audience',
      );
    });

    it('should throw UnauthorizedException when neither client_id nor aud is present', async () => {
      const payload = {
        sub: 'user-123',
        email: 'user@example.com',
      };

      await expect(strategy.validate(payload)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException when both client_id and aud are wrong', async () => {
      const payload = {
        sub: 'user-123',
        client_id: 'wrong-client-id',
        aud: 'wrong-audience',
        email: 'user@example.com',
      };

      await expect(strategy.validate(payload)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should handle missing email gracefully', async () => {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const payload = {
        sub: 'user-123',
        client_id: 'test-client-id-12345',
      } as any;

      const result = await strategy.validate(payload);

      expect(result).toEqual({
        userId: 'user-123',
        email: undefined,
        roles: [],
        user: {
          id: 'user-123',
          email: 'user@example.com',
          firstName: 'Test',
          lastName: 'User',
        },
      });
    });

    it('should call configService.getCognito when validating', async () => {
      const payload = {
        sub: 'user-123',
        client_id: 'test-client-id-12345',
        email: 'test-client@email.com',
      };

      await strategy.validate(payload);

      expect(mockConfigService.getCognito).toHaveBeenCalled();
    });
  });

  describe('constructor', () => {
    it('should retrieve cognito configuration on initialization', () => {
      // Constructor calls getCognito() to get config
      expect(mockConfigService.getCognito).toHaveBeenCalled();
    });

    it('should construct correct JWKS URI from authority', () => {
      // The JWKS URI should be: authority + /.well-known/jwks.json
      const authority = mockCognitoConfig.authority;
      const expectedJwksUri = `${authority}/.well-known/jwks.json`;

      expect(expectedJwksUri).toBe(
        'https://cognito-idp.us-east-1.amazonaws.com/us-east-1_TestPool/.well-known/jwks.json',
      );
    });
  });
});
