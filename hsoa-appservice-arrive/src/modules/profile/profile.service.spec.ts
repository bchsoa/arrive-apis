/* eslint-disable @typescript-eslint/unbound-method */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-argument */
import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { ProfileService } from './profile.service';
import {
  UserClient,
  User,
  GetUserResponse,
  CommunicationConsentClient,
} from '@hsoa/hsoa-api-auth';
import {
  AgentClient,
  AgentCommunicationPreference,
  GetAgentResponse,
} from '@hsoa/hsoa-api-brokerage';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import { ConfigService } from '@hsoa/hsoa-library-config';

describe('ProfileService', () => {
  let service: ProfileService;
  let mockConfigService: Pick<
    jest.Mocked<ConfigService>,
    'getEnvironment' | 'getLoggingConfig'
  >;
  let mockUserClient: jest.Mocked<UserClient>;
  let mockAgentClient: jest.Mocked<AgentClient>;

  // Test constants - these represent two different identifiers for the same user
  const COGNITO_SUB = 'cognito-sub-abc123'; // What Cognito/Amplify returns
  const INTERNAL_USER_ID = 'internal-uuid-xyz789'; // What's stored in our database

  beforeEach(async () => {
    // Mock config service
    mockConfigService = {
      getEnvironment: jest.fn().mockReturnValue('test'),
      getLoggingConfig: jest.fn().mockReturnValue({
        appName: 'test-profile-service',
        logLevel: 'debug',
      }),
    };

    mockUserClient = {
      findBySub: jest.fn(),
      findOne: jest.fn(),
      update: jest.fn(),
    } as any;

    mockAgentClient = {
      findByUserId: jest.fn(),
      createOrUpdate: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProfileService,
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
        {
          provide: LoggerService,
          useValue: {
            debug: jest.fn(),
            error: jest.fn(),
            log: jest.fn(),
            warn: jest.fn(),
            verbose: jest.fn(),
          },
        },
        { provide: UserClient, useValue: mockUserClient },
        { provide: AgentClient, useValue: mockAgentClient },
        {
          provide: CommunicationConsentClient,
          useValue: {
            upsertByUserId: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<ProfileService>(ProfileService);
  });

  describe('getProfile', () => {
    it('should find agent using internal user ID, not Cognito sub', async () => {
      // Arrange: User exists with internal UUID different from Cognito sub
      const mockUser: User = {
        id: INTERNAL_USER_ID, // Internal database UUID
        sub: COGNITO_SUB, // Cognito subject identifier
        email: 'agent@example.com',
        firstName: 'John',
        lastName: 'Doe',
        phone: '+15035551234',
        provider: 'cognito',
        username: 'agent@example.com',
        sourceSystem: 'ARRIVE',
        verified: true,
        enabled: true,
        createdBy: 'system',
        createdAt: new Date(),
        updatedAt: new Date(),
        deleted: false,
      } as User;

      const mockAgent: GetAgentResponse = {
        id: 'agent-id-123',
        userId: INTERNAL_USER_ID, // Agent was created with INTERNAL user ID (correct)
        companyId: 'company-123',
        licenseNumber: 'LIC-12345',
        licenseState: 'KS',
        commissionPercentage: 3.0,
        communicationPreference: AgentCommunicationPreference.BUYER,
        flatFeeCommission: 250,
      };

      // findBySub correctly finds the user
      mockUserClient.findBySub.mockResolvedValue({
        user: mockUser,
      } as GetUserResponse);

      // Agent lookup should use INTERNAL_USER_ID to find the agent
      // Currently buggy: it uses COGNITO_SUB instead
      mockAgentClient.findByUserId.mockImplementation((userId: string) => {
        // Only return agent if looked up with correct internal ID
        if (userId === INTERNAL_USER_ID) {
          return Promise.resolve(mockAgent);
        }
        // Return null if looked up with wrong ID (Cognito sub)
        return Promise.resolve(null);
      });

      // Act: Call getProfile with Cognito sub (what Flutter sends)
      const result = await service.getProfile(COGNITO_SUB);

      // Assert: Agent should be found and profile should be complete
      // This test FAILS with the current buggy implementation because:
      // - getProfile calls findByUserId(COGNITO_SUB) instead of findByUserId(INTERNAL_USER_ID)
      // - The agent lookup returns null
      // - profileCompleted is false when it should be true
      expect(mockAgentClient.findByUserId).toHaveBeenCalledWith(
        INTERNAL_USER_ID,
      );
      expect(result?.profileCompleted).toBe(true);
      expect(result?.agentId).toBe('agent-id-123');
      expect(result?.licenseNumber).toBe('LIC-12345');
      expect(result?.commissionPercentage).toBe(3.0);
      expect(result?.communicationPreference).toBe(
        AgentCommunicationPreference.BUYER,
      );
      expect(result?.flatFeeCommission).toBe(250);
    });

    it('should return user data even when agent lookup uses wrong ID', async () => {
      // This test documents the current (buggy) behavior
      const mockUser: User = {
        id: INTERNAL_USER_ID,
        sub: COGNITO_SUB,
        email: 'agent@example.com',
        firstName: 'John',
        lastName: 'Doe',
        phone: '+15035551234',
        provider: 'cognito',
        username: 'agent@example.com',
        sourceSystem: 'ARRIVE',
        verified: true,
        enabled: true,
        createdBy: 'system',
        createdAt: new Date(),
        updatedAt: new Date(),
        deleted: false,
      } as User;

      mockUserClient.findBySub.mockResolvedValue({
        user: mockUser,
      } as GetUserResponse);
      // Agent lookup will fail because it's called with wrong ID
      mockAgentClient.findByUserId.mockResolvedValue(null);

      const result = await service.getProfile(COGNITO_SUB);

      // User data IS returned (this works)
      expect(result?.firstName).toBe('John');
      expect(result?.lastName).toBe('Doe');
      expect(result?.email).toBe('agent@example.com');

      // But agent data is missing (this is the bug)
      expect(result?.profileCompleted).toBe(false);
      expect(result?.agentId).toBeUndefined();
    });

    it('should throw NotFoundException when user not found', async () => {
      mockUserClient.findBySub.mockRejectedValue(
        new NotFoundException('User not found'),
      );

      await expect(service.getProfile(COGNITO_SUB)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('completeUserProfile', () => {
    it('should create agent with internal user ID, not Cognito sub', async () => {
      // Arrange
      const mockUser: User = {
        id: INTERNAL_USER_ID,
        sub: COGNITO_SUB,
        email: 'agent@example.com',
        firstName: '',
        lastName: '',
        phone: '',
        provider: 'cognito',
        username: 'agent@example.com',
        sourceSystem: 'ARRIVE',
        verified: true,
        enabled: true,
        createdBy: 'system',
        createdAt: new Date(),
        updatedAt: new Date(),
        deleted: false,
      } as User;

      mockUserClient.findBySub.mockResolvedValue({
        user: mockUser,
      } as GetUserResponse);
      mockUserClient.update.mockResolvedValue(undefined);
      mockAgentClient.createOrUpdate.mockResolvedValue({
        id: 'new-agent-id',
      } as any);

      // Act
      const result = await service.completeUserProfile({
        userId: COGNITO_SUB, // Flutter sends Cognito sub
        firstName: 'John',
        lastName: 'Doe',
        phone: '+15035551234',
        email: 'agent@example.com',
        commissionPercentage: 2.25,
        communicationPreference: AgentCommunicationPreference.AGENT,
        flatFeeCommission: 375,
      });

      // Assert: Agent should be created with INTERNAL user ID
      expect(mockAgentClient.createOrUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: INTERNAL_USER_ID, // NOT COGNITO_SUB
          commissionPercentage: 2.25,
          communicationPreference: AgentCommunicationPreference.AGENT,
          flatFeeCommission: 375,
        }),
      );
      expect(result.agentId).toBe('new-agent-id');
    });
  });
});
