/* eslint-disable @typescript-eslint/unbound-method */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-argument */
import { Test, TestingModule } from '@nestjs/testing';
import { UserClient, User, GetUserResponse } from '@hsoa/hsoa-api-auth';
import { AgentClient, GetAgentResponse } from '@hsoa/hsoa-api-brokerage';
import { loggerProvider, LoggerService } from '@hsoa/hsoa-library-logging';
import { ProfileService } from '../src/modules/profile/profile.service';
import { ConfigService } from '@hsoa/hsoa-library-config';

/**
 * Integration test demonstrating the bug where getProfile looks up agents
 * using Cognito sub instead of internal user ID.
 *
 * Bug: profile.service.ts line 27 calls findByUserId(userId) where userId
 * is the Cognito sub, but agents are stored with internal user ID.
 */
describe('Profile Service - Agent Lookup Bug (integration)', () => {
  let service: ProfileService;
  let mockUserClient: jest.Mocked<UserClient>;
  let mockAgentClient: jest.Mocked<AgentClient>;
  let mockConfigService: Pick<
    jest.Mocked<ConfigService>,
    'getEnvironment' | 'getLoggingConfig'
  >;

  // These represent two different identifiers for the same user
  const COGNITO_SUB = 'cognito-sub-abc123';
  const INTERNAL_USER_ID = 'internal-uuid-xyz789';

  beforeAll(async () => {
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

    const moduleFixture: TestingModule = await Test.createTestingModule({
      providers: [
        ProfileService,
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
        loggerProvider,
        LoggerService,
        { provide: UserClient, useValue: mockUserClient },
        { provide: AgentClient, useValue: mockAgentClient },
      ],
    }).compile();

    service = moduleFixture.get<ProfileService>(ProfileService);
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Complete round-trip: completeUserProfile then getProfile', () => {
    it('should be able to retrieve agent after profile completion', async () => {
      // This is the full round-trip test:
      // 1. Complete profile (creates agent with internal ID)
      // 2. Get profile (should find agent)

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

      const createdAgent: GetAgentResponse = {
        id: 'new-agent-id',
        userId: INTERNAL_USER_ID,
        companyId: 'company-123',
        licenseNumber: 'LIC-12345',
        licenseState: 'KS',
        commissionPercentage: 3.0,
      };

      mockUserClient.findBySub.mockResolvedValue({
        user: mockUser,
      } as GetUserResponse);
      mockUserClient.update.mockResolvedValue(undefined);
      mockAgentClient.createOrUpdate.mockResolvedValue({
        id: 'new-agent-id',
      } as any);

      // Step 1: Complete profile
      await service.completeUserProfile({
        userId: COGNITO_SUB,
        firstName: 'John',
        lastName: 'Doe',
        phone: '+15035551234',
        email: 'agent@example.com',
      });

      // Verify agent was created with internal ID (this works correctly)
      expect(mockAgentClient.createOrUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: INTERNAL_USER_ID,
        }),
      );

      // Step 2: Get profile - should find the agent
      // Agent only responds if queried with correct internal ID
      mockAgentClient.findByUserId.mockImplementation((userId: string) => {
        if (userId === INTERNAL_USER_ID) {
          return Promise.resolve(createdAgent);
        }
        return Promise.resolve(null);
      });

      const profile = await service.getProfile(COGNITO_SUB);

      // BUG: This fails because getProfile looks up with COGNITO_SUB
      // but agent was created with INTERNAL_USER_ID
      expect(profile?.profileCompleted).toBe(true);
      expect(profile?.agentId).toBe('new-agent-id');
      expect(profile?.licenseNumber).toBe('LIC-12345');
      expect(profile?.commissionPercentage).toBe(3.0);

      // Verify the correct ID was used for agent lookup
      expect(mockAgentClient.findByUserId).toHaveBeenCalledWith(
        INTERNAL_USER_ID,
      );
    });
  });
});
