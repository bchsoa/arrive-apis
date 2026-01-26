/* eslint-disable @typescript-eslint/no-unsafe-member-access */

import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@hsoa/hsoa-library-config';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import { DocusignService, CreateEnvelopeOptions } from './docusign.service';
import * as docusign from 'docusign-esign';

// Mock the docusign-esign module
jest.mock('docusign-esign', () => {
  const mockEnvelopeDefinition = jest.fn().mockImplementation(() => ({}));
  const mockTemplateRole = jest.fn().mockImplementation(() => ({}));
  const mockTabs = jest.fn().mockImplementation(() => ({}));
  const mockText = jest.fn().mockImplementation(() => ({}));
  const mockRecipientViewRequest = jest.fn().mockImplementation(() => ({}));

  const mockEnvelopesApi = {
    createEnvelope: jest
      .fn()
      .mockResolvedValue({ envelopeId: 'test-envelope-id' }),
    createRecipientView: jest
      .fn()
      .mockResolvedValue({ url: 'https://docusign.com/sign' }),
  };

  const mockApiClient = {
    setOAuthBasePath: jest.fn(),
    addDefaultHeader: jest.fn(),
    requestJWTUserToken: jest.fn().mockResolvedValue({
      body: { access_token: 'test-access-token' },
    }),
    getUserInfo: jest.fn().mockResolvedValue({
      accounts: [
        { accountId: 'test-account', baseUri: 'https://demo.docusign.net' },
      ],
    }),
    setBasePath: jest.fn(),
  };

  return {
    ApiClient: jest.fn().mockImplementation(() => mockApiClient),
    EnvelopeDefinition: mockEnvelopeDefinition,
    TemplateRole: mockTemplateRole,
    Tabs: mockTabs,
    Text: mockText,
    RecipientViewRequest: mockRecipientViewRequest,
    EnvelopesApi: jest.fn().mockImplementation(() => mockEnvelopesApi),
  };
});

describe('DocusignService', () => {
  let service: DocusignService;
  let mockConfigService: jest.Mocked<ConfigService>;
  let mockLoggerService: jest.Mocked<LoggerService>;
  let capturedViewRequest: any;

  const createMockConfigService = (overrides: Record<string, any> = {}) => ({
    getDocuSignConfig: jest.fn().mockReturnValue({
      integrationKey: 'test-integration-key',
      userId: 'test-user-id',
      authServer: 'https://account-d.docusign.com',
      apiHost: 'https://demo.docusign.net',
      apiVersion: 'v2/',
      scopes: ['signature', 'impersonation'],
      redirectUri: 'http://localhost:3000',
      privateKeyBase64: Buffer.from('test-private-key').toString('base64'),
      baaTemplateId: 'test-template-id',
      ...overrides,
    }),
  });

  beforeEach(async () => {
    capturedViewRequest = null;

    // Reset mocks
    jest.clearAllMocks();

    // Capture the RecipientViewRequest when it's constructed
    (docusign.RecipientViewRequest as jest.Mock).mockImplementation(() => {
      capturedViewRequest = {};
      return capturedViewRequest;
    });

    mockConfigService =
      createMockConfigService() as unknown as jest.Mocked<ConfigService>;

    mockLoggerService = {
      info: jest.fn(),
      error: jest.fn(),
      warn: jest.fn(),
      debug: jest.fn(),
      verbose: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DocusignService,
        { provide: ConfigService, useValue: mockConfigService },
        { provide: LoggerService, useValue: mockLoggerService },
      ],
    }).compile();

    service = module.get<DocusignService>(DocusignService);
  });

  describe('createEmbeddedSigningSession', () => {
    const baseOptions: CreateEnvelopeOptions = {
      signerEmail: 'buyer@example.com',
      signerName: 'John Doe',
      signerClientUserId: 'buyer-123',
      roleName: 'Buyer 1',
      templateId: 'template-123',
      returnUrl: 'https://example.com/return',
    };

    describe('frameAncestors and messageOrigins configuration', () => {
      it('should set frameAncestors to include origin and DocuSign apps domain when origin is provided', async () => {
        // Arrange
        const options: CreateEnvelopeOptions = {
          ...baseOptions,
          origin: 'http://localhost:59334',
        };

        // Act
        await service.createEmbeddedSigningSession(options);

        // Assert
        expect(capturedViewRequest.frameAncestors).toBeDefined();
        expect(capturedViewRequest.frameAncestors).toContain(
          'http://localhost:59334',
        );
        expect(capturedViewRequest.frameAncestors).toContain(
          'https://apps-d.docusign.com',
        );
        expect(capturedViewRequest.frameAncestors).toHaveLength(2);
      });

      it('should set messageOrigins to only DocuSign apps domain when origin is provided', async () => {
        // Arrange
        const options: CreateEnvelopeOptions = {
          ...baseOptions,
          origin: 'http://localhost:59334',
        };

        // Act
        await service.createEmbeddedSigningSession(options);

        // Assert
        expect(capturedViewRequest.messageOrigins).toBeDefined();
        expect(capturedViewRequest.messageOrigins).toContain(
          'https://apps-d.docusign.com',
        );
        expect(capturedViewRequest.messageOrigins).toHaveLength(1);
        expect(capturedViewRequest.messageOrigins).not.toContain(
          'http://localhost:59334',
        );
      });

      it('should use demo DocuSign apps domain when authServer is account-d.docusign.com', async () => {
        // Arrange - already configured for demo in default mock
        const options: CreateEnvelopeOptions = {
          ...baseOptions,
          origin: 'https://myapp.example.com',
        };

        // Act
        await service.createEmbeddedSigningSession(options);

        // Assert
        expect(capturedViewRequest.frameAncestors).toContain(
          'https://apps-d.docusign.com',
        );
        expect(capturedViewRequest.messageOrigins).toContain(
          'https://apps-d.docusign.com',
        );
      });

      it('should use production DocuSign apps domain when authServer is account.docusign.com', async () => {
        // Arrange - reconfigure for production
        mockConfigService = createMockConfigService({
          authServer: 'https://account.docusign.com',
        }) as unknown as jest.Mocked<ConfigService>;

        // Recreate service with new config
        const module: TestingModule = await Test.createTestingModule({
          providers: [
            DocusignService,
            { provide: ConfigService, useValue: mockConfigService },
            { provide: LoggerService, useValue: mockLoggerService },
          ],
        }).compile();
        service = module.get<DocusignService>(DocusignService);

        const options: CreateEnvelopeOptions = {
          ...baseOptions,
          origin: 'https://myapp.example.com',
        };

        // Act
        await service.createEmbeddedSigningSession(options);

        // Assert
        expect(capturedViewRequest.frameAncestors).toContain(
          'https://apps.docusign.com',
        );
        expect(capturedViewRequest.messageOrigins).toContain(
          'https://apps.docusign.com',
        );
      });

      it('should not set frameAncestors or messageOrigins when origin is not provided', async () => {
        // Arrange
        const options: CreateEnvelopeOptions = {
          ...baseOptions,
          // No origin provided
        };

        // Act
        await service.createEmbeddedSigningSession(options);

        // Assert
        expect(capturedViewRequest.frameAncestors).toBeUndefined();
        expect(capturedViewRequest.messageOrigins).toBeUndefined();
      });

      it('should handle different origin formats correctly', async () => {
        // Arrange
        const options: CreateEnvelopeOptions = {
          ...baseOptions,
          origin: 'https://app.arrive.com:443',
        };

        // Act
        await service.createEmbeddedSigningSession(options);

        // Assert
        expect(capturedViewRequest.frameAncestors).toContain(
          'https://app.arrive.com:443',
        );
        expect(capturedViewRequest.frameAncestors).toContain(
          'https://apps-d.docusign.com',
        );
      });

      it('should default to demo when authServer is not configured', async () => {
        // Arrange - no authServer configured
        mockConfigService = createMockConfigService({
          authServer: undefined, // Not configured
        }) as unknown as jest.Mocked<ConfigService>;

        // Recreate service
        const module: TestingModule = await Test.createTestingModule({
          providers: [
            DocusignService,
            { provide: ConfigService, useValue: mockConfigService },
            { provide: LoggerService, useValue: mockLoggerService },
          ],
        }).compile();
        service = module.get<DocusignService>(DocusignService);

        const options: CreateEnvelopeOptions = {
          ...baseOptions,
          origin: 'http://localhost:3000',
        };

        // Act
        await service.createEmbeddedSigningSession(options);

        // Assert - should default to demo apps domain
        expect(capturedViewRequest.frameAncestors).toContain(
          'https://apps-d.docusign.com',
        );
        expect(capturedViewRequest.messageOrigins).toContain(
          'https://apps-d.docusign.com',
        );
      });
    });

    describe('basic signing session', () => {
      it('should return envelope ID and signing URL', async () => {
        // Act
        const result = await service.createEmbeddedSigningSession(baseOptions);

        // Assert
        expect(result.envelopeId).toBe('test-envelope-id');
        expect(result.signingUrl).toBe('https://docusign.com/sign');
        expect(result.expiresAt).toBeInstanceOf(Date);
      });

      it('should set returnUrl from options', async () => {
        // Act
        await service.createEmbeddedSigningSession(baseOptions);

        // Assert
        expect(capturedViewRequest.returnUrl).toBe(
          'https://example.com/return',
        );
      });

      it('should set authentication method to none', async () => {
        // Act
        await service.createEmbeddedSigningSession(baseOptions);

        // Assert
        expect(capturedViewRequest.authenticationMethod).toBe('none');
      });
    });
  });
});
