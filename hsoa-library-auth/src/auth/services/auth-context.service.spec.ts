import { UnauthorizedException } from '@nestjs/common';
import { AuthContextService } from './auth-context.service';
import { User, AuthContext } from '@hsoa/hsoa-api-auth';

describe('AuthContextService', () => {
  let service: AuthContextService;

  beforeEach(() => {
    service = new AuthContextService();
  });

  afterEach(() => {
    // Clear any async context after each test
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getUser', () => {
    it('should return undefined when no context is set', () => {
      const result = service.getUser();
      expect(result).toBeUndefined();
    });

    it('should return user when context is set', () => {
      const mockUser = {
        id: 'user-uuid',
        sub: 'cognito-sub',
        email: 'test@example.com',
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as User;

      const mockContext = {
        user: mockUser,
        sub: 'cognito-sub',
        email: 'test@example.com',
        roles: ['admin'],
      } as unknown as AuthContext;

      AuthContextService.run(mockContext, () => {
        const result = service.getUser();
        expect(result).toEqual(mockUser);
      });
    });
  });

  describe('getSub', () => {
    it('should return undefined when no context is set', () => {
      const result = service.getSub();
      expect(result).toBeUndefined();
    });

    it('should return sub when context is set', () => {
      const mockContext = {
        user: undefined,
        sub: 'cognito-sub-123',
        email: 'test@example.com',
        roles: [],
      } as unknown as AuthContext;

      AuthContextService.run(mockContext, () => {
        const result = service.getSub();
        expect(result).toBe('cognito-sub-123');
      });
    });
  });

  describe('getEmail', () => {
    it('should return undefined when no context is set', () => {
      const result = service.getEmail();
      expect(result).toBeUndefined();
    });

    it('should return email when context is set', () => {
      const mockContext = {
        user: undefined,
        sub: 'cognito-sub',
        email: 'user@example.com',
        roles: [],
      } as unknown as AuthContext;

      AuthContextService.run(mockContext, () => {
        const result = service.getEmail();
        expect(result).toBe('user@example.com');
      });
    });
  });

  describe('getRoles', () => {
    it('should return empty array when no context is set', () => {
      const result = service.getRoles();
      expect(result).toEqual([]);
    });

    it('should return roles when context is set', () => {
      const mockContext = {
        user: undefined,
        sub: 'cognito-sub',
        email: 'test@example.com',
        roles: ['admin', 'user'],
      } as unknown as AuthContext;

      AuthContextService.run(mockContext, () => {
        const result = service.getRoles();
        expect(result).toEqual(['admin', 'user']);
      });
    });

    it('should return empty array when roles is undefined', () => {
      const mockContext = {
        user: undefined,
        sub: 'cognito-sub',
        email: 'test@example.com',
        roles: undefined,
      } as unknown as AuthContext;

      AuthContextService.run(mockContext, () => {
        const result = service.getRoles();
        expect(result).toEqual([]);
      });
    });
  });

  describe('requireUser', () => {
    it('should throw UnauthorizedException when no context is set', () => {
      expect(() => service.requireUser()).toThrow(UnauthorizedException);
      expect(() => service.requireUser()).toThrow(
        'User not found in authentication context',
      );
    });

    it('should throw UnauthorizedException when user is undefined in context', () => {
      const mockContext = {
        user: undefined,
        sub: 'cognito-sub',
        email: 'test@example.com',
        roles: [],
      } as unknown as AuthContext;

      AuthContextService.run(mockContext, () => {
        expect(() => service.requireUser()).toThrow(UnauthorizedException);
        expect(() => service.requireUser()).toThrow(
          'User not found in authentication context',
        );
      });
    });

    it('should return user when context is set with valid user', () => {
      const mockUser = {
        id: 'user-uuid-123',
        sub: 'cognito-sub',
        email: 'test@example.com',
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as User;

      const mockContext = {
        user: mockUser,
        sub: 'cognito-sub',
        email: 'test@example.com',
        roles: ['admin'],
      } as unknown as AuthContext;

      AuthContextService.run(mockContext, () => {
        const result = service.requireUser();
        expect(result).toEqual(mockUser);
      });
    });
  });

  describe('requireUserId', () => {
    it('should throw UnauthorizedException when no user in context', () => {
      expect(() => service.requireUserId()).toThrow(UnauthorizedException);
      expect(() => service.requireUserId()).toThrow(
        'User not found in authentication context',
      );
    });

    it('should return user ID when user is in context', () => {
      const mockUser = {
        id: 'user-uuid-456',
        sub: 'cognito-sub',
        email: 'test@example.com',
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as User;

      const mockContext = {
        user: mockUser,
        sub: 'cognito-sub',
        email: 'test@example.com',
        roles: [],
      } as unknown as AuthContext;

      AuthContextService.run(mockContext, () => {
        const result = service.requireUserId();
        expect(result).toBe('user-uuid-456');
      });
    });
  });

  describe('requireSub', () => {
    it('should throw UnauthorizedException when no context is set', () => {
      expect(() => service.requireSub()).toThrow(UnauthorizedException);
      expect(() => service.requireSub()).toThrow(
        'Subject (sub) not found in authentication context',
      );
    });

    it('should throw UnauthorizedException when sub is undefined in context', () => {
      const mockContext = {
        user: undefined,
        sub: undefined,
        email: 'test@example.com',
        roles: [],
      } as unknown as AuthContext;

      AuthContextService.run(mockContext, () => {
        expect(() => service.requireSub()).toThrow(UnauthorizedException);
        expect(() => service.requireSub()).toThrow(
          'Subject (sub) not found in authentication context',
        );
      });
    });

    it('should return sub when context is set', () => {
      const mockContext = {
        user: undefined,
        sub: 'cognito-sub-789',
        email: 'test@example.com',
        roles: [],
      } as unknown as AuthContext;

      AuthContextService.run(mockContext, () => {
        const result = service.requireSub();
        expect(result).toBe('cognito-sub-789');
      });
    });
  });

  describe('requireEmail', () => {
    it('should throw UnauthorizedException when no context is set', () => {
      expect(() => service.requireEmail()).toThrow(UnauthorizedException);
      expect(() => service.requireEmail()).toThrow(
        'Email not found in authentication context',
      );
    });

    it('should throw UnauthorizedException when email is undefined in context', () => {
      const mockContext = {
        user: undefined,
        sub: 'cognito-sub',
        email: undefined,
        roles: [],
      } as unknown as AuthContext;

      AuthContextService.run(mockContext, () => {
        expect(() => service.requireEmail()).toThrow(UnauthorizedException);
        expect(() => service.requireEmail()).toThrow(
          'Email not found in authentication context',
        );
      });
    });

    it('should return email when context is set', () => {
      const mockContext = {
        user: undefined,
        sub: 'cognito-sub',
        email: 'required@example.com',
        roles: [],
      } as unknown as AuthContext;

      AuthContextService.run(mockContext, () => {
        const result = service.requireEmail();
        expect(result).toBe('required@example.com');
      });
    });
  });

  describe('static methods', () => {
    it('should store and retrieve context using run', () => {
      const mockContext = {
        user: undefined,
        sub: 'test-sub',
        email: 'test@example.com',
        roles: ['user'],
      } as unknown as AuthContext;

      const result = AuthContextService.run(mockContext, () => {
        const retrievedContext = AuthContextService.getContext();
        return retrievedContext;
      });

      expect(result).toEqual(mockContext);
    });

    it('should return undefined when getting context outside of run', () => {
      const result = AuthContextService.getContext();
      expect(result).toBeUndefined();
    });
  });
});
