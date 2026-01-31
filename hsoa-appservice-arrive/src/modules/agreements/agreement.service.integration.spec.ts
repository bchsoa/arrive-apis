/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-argument */
/* eslint-disable @typescript-eslint/unbound-method */
import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@hsoa/hsoa-library-config';

import { AgreementService } from './agreement.service';
import { CreateAgreementRequest } from './models/input/create-agreement.request';
import { UpdateAgreementRequest } from './models/input/update-agreement.request';
import { CreateBuyerRequest } from './models/input/create-buyer.request';
import {
  BrokerageTransactionClient,
  PartyClient,
  AgentClient,
  PartyType,
  TransactionStatus,
  BrokerageTransaction,
  Party,
} from '@hsoa/hsoa-api-brokerage';
import {
  UserClient,
  User,
  CommunicationConsentClient,
} from '@hsoa/hsoa-api-auth';
import { EmailClient, SmsClient } from '@hsoa/hsoa-api-messaging';
import {
  DocumentTemplateClient,
  DocumentTypeClient,
  DocumentClient,
  EsignDocumentClient,
  DocumentSignerClient,
} from '@hsoa/hsoa-api-documents';
import { AuthContextService } from '@hsoa/hsoa-library-auth';
import { unhash } from '@hsoa/hsoa-library-commons';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import { DocusignService } from '../esign/services/docusign.service';
import { PhmLambdaClient } from '../../clients/phm-lambda.client';

describe('AgreementService Integration Tests', () => {
  let agreementService: AgreementService;
  let mockTransactionClient: jest.Mocked<BrokerageTransactionClient>;
  let mockPartyClient: jest.Mocked<PartyClient>;
  let mockUserClient: jest.Mocked<UserClient>;
  let mockEmailClient: jest.Mocked<EmailClient>;
  let mockSmsClient: jest.Mocked<SmsClient>;
  let mockDocusignService: jest.Mocked<DocusignService>;
  let mockAuthContextService: jest.Mocked<AuthContextService>;
  let mockConfigService: Pick<
    jest.Mocked<ConfigService>,
    'getEnvironment' | 'getLoggingConfig' | 'getAppUrl' | 'getDocuSignConfig'
  >;
  let mockDocumentTemplateClient: jest.Mocked<DocumentTemplateClient>;
  let mockDocumentTypeClient: jest.Mocked<DocumentTypeClient>;
  let mockDocumentClient: jest.Mocked<DocumentClient>;
  let mockEsignDocumentClient: jest.Mocked<EsignDocumentClient>;
  let mockDocumentSignerClient: jest.Mocked<DocumentSignerClient>;
  let mockPhmLambdaClient: jest.Mocked<PhmLambdaClient>;
  let module: TestingModule;

  // Increase timeout for integration tests
  jest.setTimeout(30000);

  // ============================================================================
  // Setup & Teardown
  // ============================================================================

  beforeAll(async () => {
    // Create mocks for all dependencies
    mockTransactionClient = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
      update: jest.fn(),
      updateDraft: jest.fn(),
      remove: jest.fn(),
    } as any;

    mockPartyClient = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
      findByTransactionId: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    } as any;

    mockUserClient = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
      findBySub: jest.fn(),
      findByEmail: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    } as any;

    mockEmailClient = {
      sendTemplatedEmail: jest.fn(),
    } as any;

    mockSmsClient = {
      sendSms: jest.fn(),
      sendSmsTemplate: jest.fn(),
    } as any;

    mockDocusignService = {
      createEmbeddedSigningSession: jest.fn(),
      createSigningSessionForEnvelope: jest.fn(),
      createResponsiveHtmlPreview: jest.fn(),
      createDraftEnvelope: jest.fn(),
      getDocument: jest.fn(),
      listDocuments: jest.fn(),
    } as any;

    mockAuthContextService = {
      getUser: jest.fn(),
      getUserId: jest.fn(),
      getEmail: jest.fn(),
      getRoles: jest.fn(),
    } as any;

    mockConfigService = {
      getEnvironment: jest.fn().mockReturnValue('test'),
      getLoggingConfig: jest.fn().mockReturnValue({
        appName: 'test-microservice-documents',
        logLevel: 'debug',
      }),
      getAppUrl: jest.fn(),
      getDocuSignConfig: jest.fn().mockReturnValue({
        integrationKey: 'test-integration-key',
        userId: 'test-user-id',
        authServer: 'https://account-d.docusign.com',
        apiHost: 'https://demo.docusign.net',
        apiVersion: 'v2/',
        scopes: ['signature', 'impersonation'],
        redirectUri: 'http://localhost:3000',
        privateKeyBase64: 'test-private-key',
        baaTemplateId: 'test-template-id',
        phmLambdaUrl: 'https://test-lambda-url.com',
      }),
    } as any;

    mockDocumentTemplateClient = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
      findByDocumentTypeCode: jest.fn(),
      remove: jest.fn(),
    } as any;

    mockDocumentTypeClient = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
      findByDocumentTypeCode: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    } as any;

    mockDocumentClient = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
      findByIds: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    } as any;

    mockEsignDocumentClient = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    } as any;

    mockDocumentSignerClient = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
      findByPartyId: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    } as any;

    mockPhmLambdaClient = {
      sendMortgageQuestionnaire: jest.fn(),
    } as any;

    // Create NestJS Testing Module
    module = await Test.createTestingModule({
      providers: [
        AgreementService,
        {
          provide: BrokerageTransactionClient,
          useValue: mockTransactionClient,
        },
        {
          provide: PartyClient,
          useValue: mockPartyClient,
        },
        {
          provide: AgentClient,
          useValue: {
            findByUserId: jest.fn(),
          },
        },
        {
          provide: UserClient,
          useValue: mockUserClient,
        },
        {
          provide: HttpService,
          useValue: {
            get: jest.fn(),
            post: jest.fn(),
            put: jest.fn(),
            delete: jest.fn(),
          },
        },
        {
          provide: EmailClient,
          useValue: mockEmailClient,
        },
        {
          provide: SmsClient,
          useValue: mockSmsClient,
        },
        {
          provide: DocusignService,
          useValue: mockDocusignService,
        },
        {
          provide: AuthContextService,
          useValue: mockAuthContextService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
        {
          provide: DocumentTemplateClient,
          useValue: mockDocumentTemplateClient,
        },
        {
          provide: DocumentTypeClient,
          useValue: mockDocumentTypeClient,
        },
        {
          provide: DocumentClient,
          useValue: mockDocumentClient,
        },
        {
          provide: EsignDocumentClient,
          useValue: mockEsignDocumentClient,
        },
        {
          provide: DocumentSignerClient,
          useValue: mockDocumentSignerClient,
        },
        {
          provide: PhmLambdaClient,
          useValue: mockPhmLambdaClient,
        },
        {
          provide: CommunicationConsentClient,
          useValue: {
            upsertByUserId: jest.fn(),
            findByUserId: jest.fn().mockResolvedValue({
              consent: {
                tcpaConsentGiven: false,
              },
            }),
          },
        },
        {
          provide: LoggerService,
          useValue: {
            debug: jest.fn(),
            error: jest.fn(),
            info: jest.fn(),
            log: jest.fn(),
            warn: jest.fn(),
            verbose: jest.fn(),
          },
        },
      ],
    }).compile();

    agreementService = module.get<AgreementService>(AgreementService);
  });

  afterAll(async () => {
    if (module) {
      await module.close();
    }
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ============================================================================
  // Helper Functions
  // ============================================================================

  function createTestUser(overrides?: Partial<User>): User {
    return {
      id: overrides?.id || 'user-123',
      createdBy: 'test',
      createdAt: new Date(),
      updatedAt: new Date(),
      deleted: false,
      provider: 'cognito',
      username: 'testuser',
      firstName: overrides?.firstName || 'John',
      middleName: undefined,
      lastName: overrides?.lastName || 'Doe',
      displayName: overrides?.displayName || 'John Doe',
      email: overrides?.email || 'john.doe@example.com',
      phone: overrides?.phone || '+15035551234',
      sourceSystem: 'ARRIVE',
      sub: overrides?.sub || 'cognito-sub-123',
      verified: true,
      enabled: true,
      ...overrides,
    } as User;
  }

  function createTestTransaction(
    overrides?: Partial<BrokerageTransaction>,
  ): BrokerageTransaction {
    return {
      id: overrides?.id || 'transaction-123',
      createdBy: 'test',
      createdAt: new Date(),
      updatedAt: new Date(),
      deleted: false,
      buyerAgentId: overrides?.buyerAgentId || 'agent-123',
      sellerAgentId: overrides?.sellerAgentId || undefined,
      title: overrides?.title || '123 Main St',
      photo: overrides?.photo || undefined,
      streetDirectionPrefix: overrides?.streetDirectionPrefix || undefined,
      streetName: overrides?.streetName || 'Main',
      streetSuffix: overrides?.streetSuffix || 'St',
      unitNumber: overrides?.unitNumber || undefined,
      city: overrides?.city || 'Wichita',
      state: overrides?.state || 'Kansas',
      postalCode: overrides?.postalCode || '67202',
      reviewDate: overrides?.reviewDate || undefined,
      isUnderContract: overrides?.isUnderContract || false,
      contractDate: overrides?.contractDate || undefined,
      closedDate: overrides?.closedDate || undefined,
      closedReason: overrides?.closedReason || undefined,
      financingType: overrides?.financingType || undefined,
      propertyType: overrides?.propertyType || undefined,
      sourceSystem: overrides?.sourceSystem || ('ARRIVE' as any),
      transactionType: overrides?.transactionType || undefined,
      status: overrides?.status || TransactionStatus.PENDING,
      isActive: overrides?.isActive !== undefined ? overrides.isActive : true,
      brokerageTransactionDocuments:
        overrides?.brokerageTransactionDocuments || [],
      brokerageTransactionAgreements:
        overrides?.brokerageTransactionAgreements || [],
      ...overrides,
    } as BrokerageTransaction;
  }

  function createTestParty(overrides?: Partial<Party>): Party {
    return {
      id: overrides?.id || 'party-123',
      createdBy: 'test',
      createdAt: new Date(),
      updatedAt: new Date(),
      deleted: false,
      userId: overrides?.userId || 'user-123',
      partyType: overrides?.partyType || PartyType.BUYER,
      verified: true,
      enabled: true,
      ...overrides,
    };
  }

  function createTestAgreementRequest(
    overrides?: Partial<CreateAgreementRequest>,
  ): CreateAgreementRequest {
    const request = new CreateAgreementRequest();
    request.buyer = {
      firstName: 'John',
      lastName: 'Doe',
      email: 'john.doe@example.com',
      phone: '+15035551234',
      addressOne: '123 Main St',
      city: 'Wichita',
      state: 'Kansas',
      postalCode: '67202',
      coBuyers: [],
      ...overrides?.buyer,
    } as CreateBuyerRequest;
    request.startDate = overrides?.startDate || new Date('2025-01-01');
    request.endDate = overrides?.endDate || new Date('2026-01-01');
    request.state = overrides?.state || 'Kansas';
    request.commission =
      overrides?.commission !== undefined ? overrides.commission : 20;
    request.additionalTerms = overrides?.additionalTerms;
    return request;
  }

  function createTestUpdateAgreementRequest(
    overrides?: Partial<UpdateAgreementRequest>,
  ): UpdateAgreementRequest {
    const request = new UpdateAgreementRequest();
    request.buyer = {
      firstName: 'John',
      lastName: 'Doe',
      email: 'john.doe@example.com',
      phone: '+15035551234',
      addressOne: '123 Main St',
      city: 'Wichita',
      state: 'Kansas',
      postalCode: '67202',
      coBuyers: [],
      ...overrides?.buyer,
    } as CreateBuyerRequest;
    request.startDate = overrides?.startDate || new Date('2025-01-01');
    request.endDate = overrides?.endDate || new Date('2026-01-01');
    request.state = overrides?.state || 'Kansas';
    request.commission =
      overrides?.commission !== undefined ? overrides.commission : 20;
    request.additionalTerms = overrides?.additionalTerms;
    return request;
  }

  // ============================================================================
  // Tests: create()
  // ============================================================================

  describe('create()', () => {
    it('should create an agreement with authenticated user', async () => {
      const authenticatedUser = createTestUser({ id: 'agent-user-123' });
      const createdTransaction = createTestTransaction({
        id: 'new-transaction-123',
      });
      const buyerUser = createTestUser({
        id: 'buyer-user-123',
        email: 'john.doe@example.com',
        profile: {
          id: 'profile-123',
          userId: 'buyer-user-123',
          address1: '123 Main St',
          address2: null,
          city: 'Wichita',
          state: 'KS',
          postalCode: '67202',
          preferredUsername: 'johndoe',
          gender: null,
          birthday: null,
          locale: 'en-US',
          createdBy: 'test',
          createdAt: new Date(),
          updatedAt: new Date(),
          deleted: false,
        } as any,
      });
      const agentUser = createTestUser({
        id: 'agent-user-123',
        email: 'agent@example.com',
        profile: {
          id: 'profile-456',
          userId: 'agent-user-123',
          address1: '456 Agent St',
          address2: null,
          city: 'Wichita',
          state: 'KS',
          postalCode: '67202',
          preferredUsername: 'agent',
          gender: null,
          birthday: null,
          locale: 'en-US',
          createdBy: 'test',
          createdAt: new Date(),
          updatedAt: new Date(),
          deleted: false,
        } as any,
      });
      const buyerParty = createTestParty({
        userId: 'buyer-user-123',
        partyType: PartyType.BUYER,
      });
      const agentParty = createTestParty({
        userId: 'agent-user-123',
        partyType: PartyType.BUYER_AGENT,
        id: 'agent-party-123',
      });

      // Mock AuthContext to return authenticated user
      mockAuthContextService.getUser.mockReturnValue(authenticatedUser);

      // Mock transaction creation
      mockTransactionClient.create.mockResolvedValue({
        id: createdTransaction.id,
      });
      mockTransactionClient.findOne.mockResolvedValue({
        transaction: createdTransaction,
      });
      mockTransactionClient.update.mockResolvedValue(undefined);

      // Mock party lookup - called multiple times (in create and sendLink)
      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [buyerParty, agentParty],
      });

      // Mock user lookups - called multiple times for buyer and agent
      mockUserClient.findOne.mockImplementation((id: string) => {
        if (id === 'buyer-user-123') {
          return Promise.resolve({ user: buyerUser });
        } else if (id === 'agent-user-123') {
          return Promise.resolve({ user: agentUser });
        }
        return Promise.reject(new Error('User not found'));
      });

      // Mock DocuSign envelope creation
      mockDocusignService.createDraftEnvelope.mockResolvedValue('envelope-123');
      mockDocusignService.listDocuments.mockResolvedValue([
        {
          documentId: '1',
          name: 'Buyer Agency Agreement',
          pageCount: 5,
        },
      ]);

      // Mock document type and template lookup
      mockDocumentTypeClient.findByDocumentTypeCode.mockResolvedValue({
        documentType: {
          id: 'doc-type-id',
          documentTypeName: 'Buyer Agency Agreement',
        },
      } as any);
      mockDocumentTemplateClient.findByDocumentTypeCode.mockResolvedValue({
        documentTemplate: {
          id: 'doc-template-id',
        },
      } as any);

      // Mock document creation
      mockDocumentClient.create.mockResolvedValue({
        id: 'created-document-id',
      } as any);

      // Mock document signer creation
      mockDocumentSignerClient.create.mockResolvedValue({
        id: 'signer-id',
      } as any);

      const request = createTestAgreementRequest();
      const response = await agreementService.create(request);

      expect(response).toBeDefined();
      expect(response.transactionId).toBe('new-transaction-123');

      // Verify buyers array is returned with correct structure
      expect(response.buyers).toBeDefined();
      expect(response.buyers).toHaveLength(1);
      expect(response.buyers[0].partyId).toBe('party-123');
      expect(response.buyers[0].email).toBe('john.doe@example.com');
      expect(response.buyers[0].firstName).toBe('John');
      expect(response.buyers[0].lastName).toBe('Doe');
      expect(response.buyers[0].isPrimary).toBe(true);
      expect(response.buyers[0].hashedId).toBeDefined();
      expect(typeof response.buyers[0].hashedId).toBe('string');
      expect(response.buyers[0].hashedId.length).toBeGreaterThan(0);

      // Verify transaction client was called with agentId
      expect(mockTransactionClient.create).toHaveBeenCalledWith(
        expect.objectContaining({
          agentId: authenticatedUser.id,
        }),
      );

      // Verify document and document signer were created
      expect(mockDocumentTypeClient.findByDocumentTypeCode).toHaveBeenCalled();
      expect(
        mockDocumentTemplateClient.findByDocumentTypeCode,
      ).toHaveBeenCalled();
      expect(mockDocumentClient.create).toHaveBeenCalled();
      expect(mockDocumentSignerClient.create).toHaveBeenCalledWith(
        expect.objectContaining({
          documentId: 'created-document-id',
          partyId: 'agent-party-123',
        }),
      );

      // Email is no longer sent automatically - it's a separate action via /send-links
      expect(mockEmailClient.sendTemplatedEmail).not.toHaveBeenCalled();
    });

    it('should throw error when user is not authenticated', async () => {
      mockAuthContextService.getUser.mockReturnValue(undefined);

      const request = createTestAgreementRequest();

      await expect(agreementService.create(request)).rejects.toThrow(
        BadRequestException,
      );
      await expect(agreementService.create(request)).rejects.toThrow(
        'Current user not found in authentication context',
      );
    });

    it('should create agreement with co-buyers', async () => {
      const authenticatedUser = createTestUser({ id: 'agent-user-123' });
      const createdTransaction = createTestTransaction({
        id: 'new-transaction-123',
      });
      const buyerUser = createTestUser({
        id: 'buyer-user-123',
        profile: {
          id: 'profile-123',
          userId: 'buyer-user-123',
          address1: '123 Main St',
          address2: null,
          city: 'Wichita',
          state: 'KS',
          postalCode: '67202',
          preferredUsername: 'johndoe',
          gender: null,
          birthday: null,
          locale: 'en-US',
          createdBy: 'test',
          createdAt: new Date(),
          updatedAt: new Date(),
          deleted: false,
        } as any,
      });
      const agentUser = createTestUser({
        id: 'agent-user-123',
        profile: {
          id: 'profile-456',
          userId: 'agent-user-123',
          address1: '456 Agent St',
          address2: null,
          city: 'Wichita',
          state: 'KS',
          postalCode: '67202',
          preferredUsername: 'agent',
          gender: null,
          birthday: null,
          locale: 'en-US',
          createdBy: 'test',
          createdAt: new Date(),
          updatedAt: new Date(),
          deleted: false,
        } as any,
      });
      const buyerParty = createTestParty({
        id: 'buyer-party-123',
        userId: 'buyer-user-123',
        partyType: PartyType.BUYER,
      });
      const coBuyerParty = createTestParty({
        id: 'cobuyer-party-456',
        userId: 'cobuyer-user-456',
        partyType: PartyType.COBUYER,
      });
      const agentParty = createTestParty({
        userId: 'agent-user-123',
        partyType: PartyType.BUYER_AGENT,
      });
      const coBuyerUser = createTestUser({
        id: 'cobuyer-user-456',
        firstName: 'Jane',
        lastName: 'Smith',
        email: 'jane.smith@example.com',
        phone: '+15035551235',
      });

      mockAuthContextService.getUser.mockReturnValue(authenticatedUser);
      mockTransactionClient.create.mockResolvedValue({
        id: createdTransaction.id,
      });
      mockTransactionClient.findOne.mockResolvedValue({
        transaction: createdTransaction,
      });
      mockTransactionClient.update.mockResolvedValue(undefined);
      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [buyerParty, coBuyerParty, agentParty],
      });
      mockUserClient.findOne.mockImplementation((id: string) => {
        if (id === 'buyer-user-123') {
          return Promise.resolve({ user: buyerUser });
        } else if (id === 'agent-user-123') {
          return Promise.resolve({ user: agentUser });
        } else if (id === 'cobuyer-user-456') {
          return Promise.resolve({ user: coBuyerUser });
        }
        return Promise.reject(new Error('User not found'));
      });
      mockEmailClient.sendTemplatedEmail.mockResolvedValue({
        success: true,
      } as any);

      // Mock DocuSign envelope creation
      mockDocusignService.createDraftEnvelope.mockResolvedValue('envelope-123');
      mockDocusignService.listDocuments.mockResolvedValue([
        {
          documentId: '1',
          name: 'Buyer Agency Agreement',
          pageCount: 5,
        },
      ]);

      // Mock document type and template lookup
      mockDocumentTypeClient.findByDocumentTypeCode.mockResolvedValue({
        documentType: {
          id: 'doc-type-id',
          documentTypeName: 'Buyer Agency Agreement',
        },
      } as any);
      mockDocumentTemplateClient.findByDocumentTypeCode.mockResolvedValue({
        documentTemplate: {
          id: 'doc-template-id',
        },
      } as any);

      // Mock document creation
      mockDocumentClient.create.mockResolvedValue({
        id: 'created-document-id',
      } as any);

      // Mock document signer creation
      mockDocumentSignerClient.create.mockResolvedValue({
        id: 'signer-id',
      } as any);

      const request = createTestAgreementRequest({
        buyer: {
          firstName: 'John',
          lastName: 'Doe',
          email: 'john.doe@example.com',
          phone: '+15035551234',
          addressOne: '123 Main St',
          city: 'Wichita',
          state: 'Kansas',
          postalCode: '67202',
          coBuyers: [
            {
              firstName: 'Jane',
              lastName: 'Smith',
              email: 'jane.smith@example.com',
              phone: '+15035551235',
              addressOne: '456 Oak Ave',
              city: 'Wichita',
              state: 'Kansas',
              postalCode: '67202',
            } as any,
          ],
        } as any,
      });

      const response = await agreementService.create(request);

      expect(response).toBeDefined();
      expect(response.transactionId).toBe('new-transaction-123');

      // Verify buyers array contains both primary buyer and co-buyer
      expect(response.buyers).toBeDefined();
      expect(response.buyers).toHaveLength(2);

      // Verify primary buyer
      const primaryBuyer = response.buyers.find((b) => b.isPrimary);
      expect(primaryBuyer).toBeDefined();
      expect(primaryBuyer?.partyId).toBe('buyer-party-123');
      expect(primaryBuyer?.email).toBe('john.doe@example.com');
      expect(primaryBuyer?.firstName).toBe('John');
      expect(primaryBuyer?.lastName).toBe('Doe');
      expect(primaryBuyer?.hashedId).toBeDefined();

      // Verify co-buyer
      const coBuyer = response.buyers.find((b) => !b.isPrimary);
      expect(coBuyer).toBeDefined();
      expect(coBuyer?.partyId).toBe('cobuyer-party-456');
      expect(coBuyer?.email).toBe('jane.smith@example.com');
      expect(coBuyer?.firstName).toBe('Jane');
      expect(coBuyer?.lastName).toBe('Smith');
      expect(coBuyer?.hashedId).toBeDefined();

      // Verify hashedIds are unique
      expect(primaryBuyer?.hashedId).not.toBe(coBuyer?.hashedId);

      // Verify transaction was created with buyer and co-buyer parties
      expect(mockTransactionClient.create).toHaveBeenCalledWith(
        expect.objectContaining({
          parties: expect.arrayContaining([
            expect.objectContaining({ partyType: PartyType.BUYER }),
            expect.objectContaining({ partyType: PartyType.COBUYER }),
          ]),
        }),
      );
    });

    it('should handle transaction creation failure', async () => {
      const authenticatedUser = createTestUser();
      mockAuthContextService.getUser.mockReturnValue(authenticatedUser);
      mockTransactionClient.create.mockResolvedValue({ id: null } as any);

      const request = createTestAgreementRequest();

      await expect(agreementService.create(request)).rejects.toThrow(
        BadRequestException,
      );
      await expect(agreementService.create(request)).rejects.toThrow(
        'Could not create Agreement',
      );
    });

    it('should generate hashedId using userId (not partyId)', async () => {
      const authenticatedUser = createTestUser({ id: 'agent-user-123' });
      const createdTransaction = createTestTransaction({
        id: 'new-transaction-123',
      });
      const buyerParty = createTestParty({
        id: 'party-id-should-not-be-in-hash', // party ID
        userId: 'buyer-user-id-should-be-in-hash', // user ID - THIS should be in the hash
        partyType: PartyType.BUYER,
      });
      const agentParty = createTestParty({
        userId: 'agent-user-123',
        partyType: PartyType.BUYER_AGENT,
      });

      mockAuthContextService.getUser.mockReturnValue(authenticatedUser);
      mockTransactionClient.create.mockResolvedValue({
        id: createdTransaction.id,
      });
      mockTransactionClient.findOne.mockResolvedValue({
        transaction: createdTransaction,
      });
      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [buyerParty, agentParty],
      });

      const request = createTestAgreementRequest();
      const response = await agreementService.create(request);

      // Decode the hashedId and verify it contains userId, not partyId
      const decodedHash = unhash(response.buyers[0].hashedId);

      // Should contain the userId
      expect(decodedHash).toContain('buyerId:buyer-user-id-should-be-in-hash');
      // Should NOT contain the partyId
      expect(decodedHash).not.toContain('party-id-should-not-be-in-hash');
      // Should contain the transactionId
      expect(decodedHash).toContain('transactionId:new-transaction-123');
    });

    it('should generate unique hashedIds for primary buyer and co-buyer using their userIds', async () => {
      const authenticatedUser = createTestUser({ id: 'agent-user-123' });
      const createdTransaction = createTestTransaction({
        id: 'transaction-abc',
      });
      const buyerParty = createTestParty({
        id: 'primary-party-id',
        userId: 'primary-buyer-user-id',
        partyType: PartyType.BUYER,
      });
      const coBuyerParty = createTestParty({
        id: 'cobuyer-party-id',
        userId: 'cobuyer-user-id',
        partyType: PartyType.COBUYER,
      });
      const agentParty = createTestParty({
        userId: 'agent-user-123',
        partyType: PartyType.BUYER_AGENT,
      });

      mockAuthContextService.getUser.mockReturnValue(authenticatedUser);
      mockTransactionClient.create.mockResolvedValue({
        id: createdTransaction.id,
      });
      mockTransactionClient.findOne.mockResolvedValue({
        transaction: createdTransaction,
      });
      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [buyerParty, coBuyerParty, agentParty],
      });

      const request = createTestAgreementRequest({
        buyer: {
          firstName: 'Primary',
          lastName: 'Buyer',
          email: 'primary@example.com',
          phone: '+15035551234',
          addressOne: '123 Main St',
          city: 'Wichita',
          state: 'Kansas',
          postalCode: '67202',
          coBuyers: [
            {
              firstName: 'Co',
              lastName: 'Buyer',
              email: 'cobuyer@example.com',
              phone: '+15035551235',
            } as any,
          ],
        } as any,
      });

      const response = await agreementService.create(request);

      // Verify primary buyer hash contains their userId
      const primaryBuyer = response.buyers.find((b) => b.isPrimary);
      const primaryDecodedHash = unhash(primaryBuyer!.hashedId);
      expect(primaryDecodedHash).toContain('buyerId:primary-buyer-user-id');
      expect(primaryDecodedHash).not.toContain('primary-party-id');

      // Verify co-buyer hash contains their userId
      const coBuyer = response.buyers.find((b) => !b.isPrimary);
      const coBuyerDecodedHash = unhash(coBuyer!.hashedId);
      expect(coBuyerDecodedHash).toContain('buyerId:cobuyer-user-id');
      expect(coBuyerDecodedHash).not.toContain('cobuyer-party-id');
    });

    it('should throw ConflictException when agent profile is missing firstName', async () => {
      const userWithoutFirstName = createTestUser({
        id: 'agent-user-123',
        firstName: undefined,
      });
      mockAuthContextService.getUser.mockReturnValue(userWithoutFirstName);

      const request = createTestAgreementRequest();

      await expect(agreementService.create(request)).rejects.toThrow(
        ConflictException,
      );
      await expect(agreementService.create(request)).rejects.toThrow(
        'Agent profile is incomplete. Please complete your profile with first and last name before creating agreements.',
      );
    });

    it('should throw ConflictException when agent profile is missing lastName', async () => {
      const userWithoutLastName = createTestUser({
        id: 'agent-user-123',
        lastName: undefined,
      });
      mockAuthContextService.getUser.mockReturnValue(userWithoutLastName);

      const request = createTestAgreementRequest();

      await expect(agreementService.create(request)).rejects.toThrow(
        ConflictException,
      );
      await expect(agreementService.create(request)).rejects.toThrow(
        'Agent profile is incomplete. Please complete your profile with first and last name before creating agreements.',
      );
    });

    it('should save agreement as draft without creating DocuSign envelope when isDraft=true', async () => {
      const authenticatedUser = createTestUser({ id: 'agent-user-123' });
      const createdTransaction = createTestTransaction({
        id: 'draft-transaction-123',
      });
      const buyerParty = createTestParty({
        userId: 'buyer-user-123',
        partyType: PartyType.BUYER,
      });
      const agentParty = createTestParty({
        userId: 'agent-user-123',
        partyType: PartyType.BUYER_AGENT,
        id: 'agent-party-123',
      });

      // Mock AuthContext to return authenticated user
      mockAuthContextService.getUser.mockReturnValue(authenticatedUser);

      // Mock transaction creation
      mockTransactionClient.create.mockResolvedValue({
        id: createdTransaction.id,
      });
      mockTransactionClient.findOne.mockResolvedValue({
        transaction: createdTransaction,
      });

      // Mock party lookup
      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [buyerParty, agentParty],
      });

      const request = createTestAgreementRequest();
      request.isDraft = true;

      const response = await agreementService.create(request);

      expect(response).toBeDefined();
      expect(response.transactionId).toBe('draft-transaction-123');
      expect(response.buyers).toHaveLength(1);

      // Verify NO DocuSign envelope was created
      expect(response.envelopeId).toBeUndefined();
      expect(response.documents).toEqual([]);

      // Verify DocuSign service was NOT called
      expect(mockDocusignService.createDraftEnvelope).not.toHaveBeenCalled();
      expect(mockDocusignService.listDocuments).not.toHaveBeenCalled();

      // Verify document and document signers were NOT created
      expect(
        mockDocumentTypeClient.findByDocumentTypeCode,
      ).not.toHaveBeenCalled();
      expect(
        mockDocumentTemplateClient.findByDocumentTypeCode,
      ).not.toHaveBeenCalled();
      expect(mockDocumentClient.create).not.toHaveBeenCalled();
      expect(mockDocumentSignerClient.create).not.toHaveBeenCalled();

      // Verify transaction update was NOT called (no envelope to save)
      expect(mockTransactionClient.update).not.toHaveBeenCalled();
    });

    it('should create DocuSign envelope when isDraft=false (default behavior)', async () => {
      const authenticatedUser = createTestUser({ id: 'agent-user-123' });
      const createdTransaction = createTestTransaction({
        id: 'new-transaction-456',
      });
      const buyerUser = createTestUser({
        id: 'buyer-user-123',
        email: 'john.doe@example.com',
        profile: {
          id: 'profile-123',
          userId: 'buyer-user-123',
          address1: '123 Main St',
          address2: null,
          city: 'Wichita',
          state: 'KS',
          postalCode: '67202',
          preferredUsername: 'johndoe',
          gender: null,
          birthday: null,
          locale: 'en-US',
          createdBy: 'test',
          createdAt: new Date(),
          updatedAt: new Date(),
          deleted: false,
        } as any,
      });
      const agentUser = createTestUser({
        id: 'agent-user-123',
        email: 'agent@example.com',
        profile: {
          id: 'profile-456',
          userId: 'agent-user-123',
          address1: '456 Agent St',
          address2: null,
          city: 'Wichita',
          state: 'KS',
          postalCode: '67202',
          preferredUsername: 'agent',
          gender: null,
          birthday: null,
          locale: 'en-US',
          createdBy: 'test',
          createdAt: new Date(),
          updatedAt: new Date(),
          deleted: false,
        } as any,
      });
      const buyerParty = createTestParty({
        userId: 'buyer-user-123',
        partyType: PartyType.BUYER,
      });
      const agentParty = createTestParty({
        userId: 'agent-user-123',
        partyType: PartyType.BUYER_AGENT,
        id: 'agent-party-123',
      });

      mockAuthContextService.getUser.mockReturnValue(authenticatedUser);
      mockTransactionClient.create.mockResolvedValue({
        id: createdTransaction.id,
      });
      mockTransactionClient.findOne.mockResolvedValue({
        transaction: createdTransaction,
      });
      mockTransactionClient.update.mockResolvedValue(undefined);
      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [buyerParty, agentParty],
      });
      mockUserClient.findOne.mockImplementation((id: string) => {
        if (id === 'buyer-user-123') {
          return Promise.resolve({ user: buyerUser });
        } else if (id === 'agent-user-123') {
          return Promise.resolve({ user: agentUser });
        }
        return Promise.reject(new Error('User not found'));
      });

      // Mock DocuSign envelope creation
      mockDocusignService.createDraftEnvelope.mockResolvedValue('envelope-456');
      mockDocusignService.listDocuments.mockResolvedValue([
        {
          documentId: '1',
          name: 'Buyer Agency Agreement',
          pageCount: 5,
        },
      ]);

      // Mock document type and template lookup
      mockDocumentTypeClient.findByDocumentTypeCode.mockResolvedValue({
        documentType: {
          id: 'doc-type-id',
          documentTypeName: 'Buyer Agency Agreement',
        },
      } as any);
      mockDocumentTemplateClient.findByDocumentTypeCode.mockResolvedValue({
        documentTemplate: {
          id: 'doc-template-id',
        },
      } as any);

      // Mock document creation
      mockDocumentClient.create.mockResolvedValue({
        id: 'created-document-id',
      } as any);

      // Mock document signer creation
      mockDocumentSignerClient.create.mockResolvedValue({
        id: 'signer-id',
      } as any);

      const request = createTestAgreementRequest();
      request.isDraft = false; // Explicitly set to false

      const response = await agreementService.create(request);

      expect(response).toBeDefined();
      expect(response.transactionId).toBe('new-transaction-456');

      // Verify DocuSign envelope WAS created
      expect(response.envelopeId).toBe('envelope-456');
      expect(response.documents).toHaveLength(1);
      expect(response.documents![0].name).toBe('Buyer Agency Agreement');

      // Verify DocuSign service WAS called
      expect(mockDocusignService.createDraftEnvelope).toHaveBeenCalled();
      expect(mockDocusignService.listDocuments).toHaveBeenCalledWith(
        'envelope-456',
      );

      // Verify document and document signers WERE created
      expect(mockDocumentTypeClient.findByDocumentTypeCode).toHaveBeenCalled();
      expect(mockDocumentClient.create).toHaveBeenCalled();
      expect(mockDocumentSignerClient.create).toHaveBeenCalled();
    });

    it('should create DocuSign envelope when isDraft is undefined (default behavior)', async () => {
      const authenticatedUser = createTestUser({ id: 'agent-user-123' });
      const createdTransaction = createTestTransaction({
        id: 'new-transaction-789',
      });
      const buyerUser = createTestUser({
        id: 'buyer-user-123',
        email: 'john.doe@example.com',
        profile: {
          id: 'profile-123',
          userId: 'buyer-user-123',
          address1: '123 Main St',
          address2: null,
          city: 'Wichita',
          state: 'KS',
          postalCode: '67202',
          preferredUsername: 'johndoe',
          gender: null,
          birthday: null,
          locale: 'en-US',
          createdBy: 'test',
          createdAt: new Date(),
          updatedAt: new Date(),
          deleted: false,
        } as any,
      });
      const agentUser = createTestUser({
        id: 'agent-user-123',
        email: 'agent@example.com',
        profile: {
          id: 'profile-456',
          userId: 'agent-user-123',
          address1: '456 Agent St',
          address2: null,
          city: 'Wichita',
          state: 'KS',
          postalCode: '67202',
          preferredUsername: 'agent',
          gender: null,
          birthday: null,
          locale: 'en-US',
          createdBy: 'test',
          createdAt: new Date(),
          updatedAt: new Date(),
          deleted: false,
        } as any,
      });
      const buyerParty = createTestParty({
        userId: 'buyer-user-123',
        partyType: PartyType.BUYER,
      });
      const agentParty = createTestParty({
        userId: 'agent-user-123',
        partyType: PartyType.BUYER_AGENT,
        id: 'agent-party-123',
      });

      mockAuthContextService.getUser.mockReturnValue(authenticatedUser);
      mockTransactionClient.create.mockResolvedValue({
        id: createdTransaction.id,
      });
      mockTransactionClient.findOne.mockResolvedValue({
        transaction: createdTransaction,
      });
      mockTransactionClient.update.mockResolvedValue(undefined);
      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [buyerParty, agentParty],
      });
      mockUserClient.findOne.mockImplementation((id: string) => {
        if (id === 'buyer-user-123') {
          return Promise.resolve({ user: buyerUser });
        } else if (id === 'agent-user-123') {
          return Promise.resolve({ user: agentUser });
        }
        return Promise.reject(new Error('User not found'));
      });

      // Mock DocuSign envelope creation
      mockDocusignService.createDraftEnvelope.mockResolvedValue('envelope-789');
      mockDocusignService.listDocuments.mockResolvedValue([
        {
          documentId: '1',
          name: 'Buyer Agency Agreement',
          pageCount: 5,
        },
      ]);

      // Mock document type and template lookup
      mockDocumentTypeClient.findByDocumentTypeCode.mockResolvedValue({
        documentType: {
          id: 'doc-type-id',
          documentTypeName: 'Buyer Agency Agreement',
        },
      } as any);
      mockDocumentTemplateClient.findByDocumentTypeCode.mockResolvedValue({
        documentTemplate: {
          id: 'doc-template-id',
        },
      } as any);

      // Mock document creation
      mockDocumentClient.create.mockResolvedValue({
        id: 'created-document-id',
      } as any);

      // Mock document signer creation
      mockDocumentSignerClient.create.mockResolvedValue({
        id: 'signer-id',
      } as any);

      const request = createTestAgreementRequest();
      // isDraft is undefined (not set)

      const response = await agreementService.create(request);

      expect(response).toBeDefined();
      expect(response.transactionId).toBe('new-transaction-789');

      // Verify DocuSign envelope WAS created (default behavior when isDraft is undefined)
      expect(response.envelopeId).toBe('envelope-789');
      expect(mockDocusignService.createDraftEnvelope).toHaveBeenCalled();
    });
  });

  // ============================================================================
  // Tests: update()
  // ============================================================================

  describe('update()', () => {
    it('should call updateDraft when updating an existing draft', async () => {
      const authenticatedUser = createTestUser({ id: 'agent-user-123' });
      const existingTransaction = createTestTransaction({
        id: 'existing-draft-123',
      });
      const buyerParty = createTestParty({
        userId: 'buyer-user-123',
        partyType: PartyType.BUYER,
      });
      const agentParty = createTestParty({
        userId: 'agent-user-123',
        partyType: PartyType.BUYER_AGENT,
        id: 'agent-party-123',
      });

      mockAuthContextService.getUser.mockReturnValue(authenticatedUser);

      // Mock updateDraft (not create)
      mockTransactionClient.updateDraft.mockResolvedValue(undefined);
      mockTransactionClient.findOne.mockResolvedValue({
        transaction: existingTransaction,
      });
      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [buyerParty, agentParty],
      });

      const request = createTestUpdateAgreementRequest();
      request.isDraft = true; // Still saving as draft

      const response = await agreementService.update(
        'existing-draft-123',
        request,
      );

      expect(response).toBeDefined();
      expect(response.transactionId).toBe('existing-draft-123');

      // Verify updateDraft was called instead of create
      expect(mockTransactionClient.updateDraft).toHaveBeenCalledWith(
        'existing-draft-123',
        expect.objectContaining({
          agentId: 'agent-user-123',
        }),
      );
      expect(mockTransactionClient.create).not.toHaveBeenCalled();
    });

    it('should update draft and create envelope when isDraft=false', async () => {
      const authenticatedUser = createTestUser({ id: 'agent-user-123' });
      const existingTransaction = createTestTransaction({
        id: 'existing-draft-456',
      });
      const buyerUser = createTestUser({
        id: 'buyer-user-123',
        email: 'john.doe@example.com',
        profile: {
          id: 'profile-123',
          userId: 'buyer-user-123',
          address1: '123 Main St',
          address2: null,
          city: 'Wichita',
          state: 'KS',
          postalCode: '67202',
          preferredUsername: 'johndoe',
          gender: null,
          birthday: null,
          locale: 'en-US',
          createdBy: 'test',
          createdAt: new Date(),
          updatedAt: new Date(),
          deleted: false,
        } as any,
      });
      const agentUser = createTestUser({
        id: 'agent-user-123',
        email: 'agent@example.com',
        profile: {
          id: 'profile-456',
          userId: 'agent-user-123',
          address1: '456 Agent St',
          address2: null,
          city: 'Wichita',
          state: 'KS',
          postalCode: '67202',
          preferredUsername: 'agent',
          gender: null,
          birthday: null,
          locale: 'en-US',
          createdBy: 'test',
          createdAt: new Date(),
          updatedAt: new Date(),
          deleted: false,
        } as any,
      });
      const buyerParty = createTestParty({
        userId: 'buyer-user-123',
        partyType: PartyType.BUYER,
      });
      const agentParty = createTestParty({
        userId: 'agent-user-123',
        partyType: PartyType.BUYER_AGENT,
        id: 'agent-party-123',
      });

      mockAuthContextService.getUser.mockReturnValue(authenticatedUser);
      mockTransactionClient.updateDraft.mockResolvedValue(undefined);
      mockTransactionClient.findOne.mockResolvedValue({
        transaction: existingTransaction,
      });
      mockTransactionClient.update.mockResolvedValue(undefined);
      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [buyerParty, agentParty],
      });
      mockUserClient.findOne.mockImplementation((id: string) => {
        if (id === 'buyer-user-123') {
          return Promise.resolve({ user: buyerUser });
        } else if (id === 'agent-user-123') {
          return Promise.resolve({ user: agentUser });
        }
        return Promise.reject(new Error('User not found'));
      });

      // Mock DocuSign envelope creation
      mockDocusignService.createDraftEnvelope.mockResolvedValue(
        'finalized-envelope-123',
      );
      mockDocusignService.listDocuments.mockResolvedValue([
        {
          documentId: '1',
          name: 'Buyer Agency Agreement',
          pageCount: 5,
        },
      ]);

      // Mock document type and template lookup
      mockDocumentTypeClient.findByDocumentTypeCode.mockResolvedValue({
        documentType: {
          id: 'doc-type-id',
          documentTypeName: 'Buyer Agency Agreement',
        },
      } as any);
      mockDocumentTemplateClient.findByDocumentTypeCode.mockResolvedValue({
        documentTemplate: {
          id: 'doc-template-id',
        },
      } as any);

      // Mock document creation
      mockDocumentClient.create.mockResolvedValue({
        id: 'created-document-id',
      } as any);

      // Mock document signer creation
      mockDocumentSignerClient.create.mockResolvedValue({
        id: 'signer-id',
      } as any);

      const request = createTestUpdateAgreementRequest();
      request.isDraft = false; // Finalizing the draft

      const response = await agreementService.update(
        'existing-draft-456',
        request,
      );

      expect(response).toBeDefined();
      expect(response.transactionId).toBe('existing-draft-456');

      // Verify updateDraft was called
      expect(mockTransactionClient.updateDraft).toHaveBeenCalledWith(
        'existing-draft-456',
        expect.objectContaining({
          agentId: 'agent-user-123',
        }),
      );
      expect(mockTransactionClient.create).not.toHaveBeenCalled();

      // Verify DocuSign envelope WAS created (finalizing the draft)
      expect(response.envelopeId).toBe('finalized-envelope-123');
      expect(mockDocusignService.createDraftEnvelope).toHaveBeenCalled();
    });
  });

  // ============================================================================
  // Tests: findAll()
  // ============================================================================

  describe('findAll()', () => {
    const testAgentUserId = 'test-agent-user-id';
    const mockUser = { id: testAgentUserId, email: 'agent@test.com' };

    beforeEach(() => {
      // Set up authenticated user for all findAll tests
      // Note: We use getUser().id (database UUID), not getUserId() (Cognito sub)
      mockAuthContextService.getUser.mockReturnValue(mockUser as any);
      mockDocumentSignerClient.findByPartyId.mockResolvedValue({
        documentSigners: [],
      });
    });

    it('should throw ConflictException when user is not authenticated', async () => {
      mockAuthContextService.getUser.mockReturnValue(undefined);

      await expect(agreementService.findAll()).rejects.toThrow(
        ConflictException,
      );
      await expect(agreementService.findAll()).rejects.toThrow(
        'Current user not found in authentication context',
      );
    });

    it('should return empty array when no transactions exist', async () => {
      mockTransactionClient.findAll.mockResolvedValue({ transactions: [] });

      const response = await agreementService.findAll();

      expect(response.agreements).toBeDefined();
      expect(response.agreements).toHaveLength(0);
      expect(mockTransactionClient.findAll).toHaveBeenCalledWith(
        testAgentUserId,
      );
    });

    it('should filter agreements by authenticated agent userId', async () => {
      const transaction1 = createTestTransaction({ id: 'transaction-1' });
      const transaction2 = createTestTransaction({ id: 'transaction-2' });
      const buyerUser = createTestUser({ id: 'buyer-user-123' });
      const agentUser = createTestUser({ id: 'agent-user-123' });
      const buyerParty = createTestParty({
        userId: 'buyer-user-123',
        partyType: PartyType.BUYER,
      });
      const agentParty = createTestParty({
        userId: 'agent-user-123',
        partyType: PartyType.BUYER_AGENT,
      });

      mockTransactionClient.findAll.mockResolvedValue({
        transactions: [transaction1, transaction2],
      });

      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [buyerParty, agentParty],
      });

      mockUserClient.findOne
        .mockResolvedValue({ user: buyerUser })
        .mockResolvedValue({ user: agentUser });

      mockDocumentClient.findByIds.mockResolvedValue({
        documents: [],
      } as any);

      const response = await agreementService.findAll();

      expect(response.agreements).toHaveLength(2);
      expect(mockTransactionClient.findAll).toHaveBeenCalledWith(
        testAgentUserId,
      );
      expect(mockTransactionClient.findAll).toHaveBeenCalledTimes(1);
    });

    it('should handle errors gracefully and continue processing', async () => {
      const transaction1 = createTestTransaction({ id: 'transaction-1' });
      const transaction2 = createTestTransaction({ id: 'transaction-2' });
      const buyerUser = createTestUser();
      const agentUser = createTestUser({ id: 'agent-user-123' });
      const buyerParty = createTestParty({ partyType: PartyType.BUYER });
      const agentParty = createTestParty({
        userId: 'agent-user-123',
        partyType: PartyType.BUYER_AGENT,
      });

      mockTransactionClient.findAll.mockResolvedValue({
        transactions: [transaction1, transaction2],
      });

      // First transaction succeeds
      mockPartyClient.findByTransactionId
        .mockResolvedValueOnce({
          parties: [buyerParty, agentParty],
        })
        // Second transaction fails
        .mockRejectedValueOnce(new Error('Party lookup failed'));

      mockUserClient.findOne
        .mockResolvedValueOnce({ user: buyerUser })
        .mockResolvedValueOnce({ user: agentUser });

      const response = await agreementService.findAll();

      // Should only include successful transactions
      expect(response.agreements.length).toBeLessThanOrEqual(2);
      expect(mockTransactionClient.findAll).toHaveBeenCalledWith(
        testAgentUserId,
      );
    });

    it('should fetch documents and include page counts in findAll response', async () => {
      const transaction = createTestTransaction({
        id: 'transaction-with-docs',
        brokerageTransactionDocuments: [
          {
            id: 'tx-doc-1',
            documentId: 'doc-uuid-1',
            brokerageTransactionId: 'transaction-with-docs',
          },
        ] as any,
      });
      const buyerUser = createTestUser({ id: 'buyer-user-123' });
      const agentUser = createTestUser({ id: 'agent-user-123' });
      const buyerParty = createTestParty({
        userId: 'buyer-user-123',
        partyType: PartyType.BUYER,
      });
      const agentParty = createTestParty({
        userId: 'agent-user-123',
        partyType: PartyType.BUYER_AGENT,
      });

      mockTransactionClient.findAll.mockResolvedValue({
        transactions: [transaction],
      });
      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [buyerParty, agentParty],
      });
      mockUserClient.findOne
        .mockResolvedValueOnce({ user: buyerUser })
        .mockResolvedValueOnce({ user: agentUser });
      mockDocumentClient.findByIds.mockResolvedValue({
        documents: [
          { id: 'doc-uuid-1', documentPages: 10, documentName: 'BAA' },
        ],
      } as any);

      const response = await agreementService.findAll();

      expect(response.agreements).toHaveLength(1);
      expect(mockDocumentClient.findByIds).toHaveBeenCalledWith(['doc-uuid-1']);
      expect(response.agreements[0].documents).toBeDefined();
      expect(response.agreements[0].documents).toHaveLength(1);
      expect(response.agreements[0].documents[0].pageCount).toBe(10);
    });

    it('should handle multiple transactions with different documents in findAll', async () => {
      const transaction1 = createTestTransaction({
        id: 'transaction-1',
        brokerageTransactionDocuments: [
          {
            id: 'tx-doc-1',
            documentId: 'doc-uuid-1',
            brokerageTransactionId: 'transaction-1',
          },
        ] as any,
      });
      const transaction2 = createTestTransaction({
        id: 'transaction-2',
        brokerageTransactionDocuments: [
          {
            id: 'tx-doc-2',
            documentId: 'doc-uuid-2',
            brokerageTransactionId: 'transaction-2',
          },
        ] as any,
      });
      const buyerUser1 = createTestUser({ id: 'buyer-user-1' });
      const buyerUser2 = createTestUser({ id: 'buyer-user-2' });
      const agentUser = createTestUser({ id: 'agent-user-123' });
      const buyerParty1 = createTestParty({
        userId: 'buyer-user-1',
        partyType: PartyType.BUYER,
      });
      const buyerParty2 = createTestParty({
        userId: 'buyer-user-2',
        partyType: PartyType.BUYER,
      });
      const agentParty = createTestParty({
        userId: 'agent-user-123',
        partyType: PartyType.BUYER_AGENT,
      });

      mockTransactionClient.findAll.mockResolvedValue({
        transactions: [transaction1, transaction2],
      });
      mockPartyClient.findByTransactionId
        .mockResolvedValueOnce({ parties: [buyerParty1, agentParty] })
        .mockResolvedValueOnce({ parties: [buyerParty2, agentParty] });
      mockUserClient.findOne
        .mockResolvedValueOnce({ user: buyerUser1 })
        .mockResolvedValueOnce({ user: agentUser })
        .mockResolvedValueOnce({ user: buyerUser2 })
        .mockResolvedValueOnce({ user: agentUser });
      mockDocumentClient.findByIds
        .mockResolvedValueOnce({
          documents: [
            { id: 'doc-uuid-1', documentPages: 5, documentName: 'BAA 1' },
          ],
        } as any)
        .mockResolvedValueOnce({
          documents: [
            { id: 'doc-uuid-2', documentPages: 8, documentName: 'BAA 2' },
          ],
        } as any);

      const response = await agreementService.findAll();

      expect(response.agreements).toHaveLength(2);
      expect(mockDocumentClient.findByIds).toHaveBeenCalledTimes(2);
      expect(response.agreements[0].documents[0].pageCount).toBe(5);
      expect(response.agreements[1].documents[0].pageCount).toBe(8);
    });
  });

  // ============================================================================
  // Tests: findOne()
  // ============================================================================

  describe('findOne()', () => {
    it('should return agreement by hashed ID', async () => {
      const transaction = createTestTransaction({
        brokerageTransactionDocuments: [
          { documentId: 'doc-1', brokerageTransactionId: 'transaction-123' },
        ] as any,
      });
      const buyerUser = createTestUser({ id: 'buyer-user-123' });
      const agentUser = createTestUser({ id: 'agent-user-123' });
      const buyerParty = createTestParty({
        userId: 'buyer-user-123',
        partyType: PartyType.BUYER,
      });
      const agentParty = createTestParty({
        userId: 'agent-user-123',
        partyType: PartyType.BUYER_AGENT,
        id: 'agent-party-123',
      });

      mockTransactionClient.findOne.mockResolvedValue({ transaction });
      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [buyerParty, agentParty],
      });
      mockUserClient.findOne
        .mockResolvedValueOnce({ user: buyerUser })
        .mockResolvedValueOnce({ user: agentUser });
      mockDocumentClient.findByIds.mockResolvedValue({
        documents: [{ id: 'doc-1', documentPages: 5 }],
      } as any);

      // Create a valid hashed ID format
      const hashedId = Buffer.from(
        'buyerId:buyer-user-123+transactionId:transaction-123',
      ).toString('base64');

      const response = await agreementService.findOne(hashedId);

      expect(response).toBeDefined();
      expect(response.buyer).toBeDefined();
      expect(response.agent).toBeDefined();
      expect(mockTransactionClient.findOne).toHaveBeenCalledWith(
        'transaction-123',
      );
      expect(mockDocumentClient.findByIds).toHaveBeenCalledWith(['doc-1']);
    });

    it('should throw error for invalid hashed ID', async () => {
      const invalidHashedId = 'invalid-hash';

      await expect(agreementService.findOne(invalidHashedId)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw error when buyer party not found', async () => {
      const transaction = createTestTransaction();
      const agentParty = createTestParty({ partyType: PartyType.BUYER_AGENT });

      mockTransactionClient.findOne.mockResolvedValue({ transaction });
      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [agentParty], // No buyer party
      });

      const hashedId = Buffer.from(
        'buyerId:buyer-user-123+transactionId:transaction-123',
      ).toString('base64');

      await expect(agreementService.findOne(hashedId)).rejects.toThrow(
        BadRequestException,
      );
      await expect(agreementService.findOne(hashedId)).rejects.toThrow(
        'Buyer party not found',
      );
    });

    it('should throw error when agent party not found', async () => {
      const transaction = createTestTransaction();
      const buyerParty = createTestParty({
        userId: 'buyer-user-123',
        partyType: PartyType.BUYER,
      });

      mockTransactionClient.findOne.mockResolvedValue({ transaction });
      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [buyerParty], // No agent party
      });

      const hashedId = Buffer.from(
        'buyerId:buyer-user-123+transactionId:transaction-123',
      ).toString('base64');

      await expect(agreementService.findOne(hashedId)).rejects.toThrow(
        BadRequestException,
      );
      await expect(agreementService.findOne(hashedId)).rejects.toThrow(
        'Buyer agent not found',
      );
    });

    it('should return agreement for co-buyer using COBUYER party type', async () => {
      const transaction = createTestTransaction({
        brokerageTransactionDocuments: [],
      });
      const coBuyerUser = createTestUser({ id: 'cobuyer-user-456' });
      const agentUser = createTestUser({ id: 'agent-user-123' });

      // Primary buyer and co-buyer with different userIds
      const primaryBuyerParty = createTestParty({
        id: 'primary-party-id',
        userId: 'primary-buyer-user-123',
        partyType: PartyType.BUYER,
      });
      const coBuyerParty = createTestParty({
        id: 'cobuyer-party-id',
        userId: 'cobuyer-user-456',
        partyType: PartyType.COBUYER,
      });
      const agentParty = createTestParty({
        userId: 'agent-user-123',
        partyType: PartyType.BUYER_AGENT,
        id: 'agent-party-123',
      });

      mockTransactionClient.findOne.mockResolvedValue({ transaction });
      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [primaryBuyerParty, coBuyerParty, agentParty],
      });
      mockUserClient.findOne
        .mockResolvedValueOnce({ user: coBuyerUser })
        .mockResolvedValueOnce({ user: agentUser });
      mockDocumentClient.findByIds.mockResolvedValue({
        documents: [],
      } as any);

      // Hash with co-buyer's userId
      const hashedId = Buffer.from(
        'buyerId:cobuyer-user-456+transactionId:transaction-123',
      ).toString('base64');

      const response = await agreementService.findOne(hashedId);

      expect(response).toBeDefined();
      expect(response.buyer).toBeDefined();
      // Verify we fetched the co-buyer user, not the primary buyer
      expect(mockUserClient.findOne).toHaveBeenCalledWith('cobuyer-user-456');
    });

    it('should reject when userId in hash does not match any party', async () => {
      const transaction = createTestTransaction();
      const primaryBuyerParty = createTestParty({
        id: 'primary-party-id',
        userId: 'primary-buyer-user-123',
        partyType: PartyType.BUYER,
      });
      const agentParty = createTestParty({
        userId: 'agent-user-123',
        partyType: PartyType.BUYER_AGENT,
      });

      mockTransactionClient.findOne.mockResolvedValue({ transaction });
      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [primaryBuyerParty, agentParty],
      });

      // Hash has a userId that doesn't exist in the parties
      const hashedId = Buffer.from(
        'buyerId:non-existent-user-id+transactionId:transaction-123',
      ).toString('base64');

      await expect(agreementService.findOne(hashedId)).rejects.toThrow(
        BadRequestException,
      );
      await expect(agreementService.findOne(hashedId)).rejects.toThrow(
        'Buyer party not found',
      );
    });

    it('should fetch documents and include page counts in response', async () => {
      const transaction = createTestTransaction({
        id: 'transaction-with-docs',
        brokerageTransactionDocuments: [
          {
            id: 'tx-doc-1',
            documentId: 'doc-uuid-1',
            brokerageTransactionId: 'transaction-with-docs',
          },
          {
            id: 'tx-doc-2',
            documentId: 'doc-uuid-2',
            brokerageTransactionId: 'transaction-with-docs',
          },
        ] as any,
      });
      const buyerUser = createTestUser({ id: 'buyer-user-123' });
      const agentUser = createTestUser({ id: 'agent-user-123' });
      const buyerParty = createTestParty({
        userId: 'buyer-user-123',
        partyType: PartyType.BUYER,
      });
      const agentParty = createTestParty({
        userId: 'agent-user-123',
        partyType: PartyType.BUYER_AGENT,
        id: 'agent-party-123',
      });

      mockTransactionClient.findOne.mockResolvedValue({ transaction });
      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [buyerParty, agentParty],
      });
      mockUserClient.findOne
        .mockResolvedValueOnce({ user: buyerUser })
        .mockResolvedValueOnce({ user: agentUser });
      mockDocumentClient.findByIds.mockResolvedValue({
        documents: [
          { id: 'doc-uuid-1', documentPages: 5, documentName: 'BAA' },
          { id: 'doc-uuid-2', documentPages: 3, documentName: 'Addendum' },
        ],
      } as any);

      const hashedId = Buffer.from(
        'buyerId:buyer-user-123+transactionId:transaction-with-docs',
      ).toString('base64');

      const response = await agreementService.findOne(hashedId);

      expect(mockDocumentClient.findByIds).toHaveBeenCalledWith([
        'doc-uuid-1',
        'doc-uuid-2',
      ]);

      // Verify response includes documents with page counts
      expect(response.documents).toBeDefined();
      expect(response.documents).toHaveLength(2);
      expect(response.documents[0].pageCount).toBe(5);
      expect(response.documents[1].pageCount).toBe(3);
    });

    it('should handle transaction with no documents', async () => {
      const transaction = createTestTransaction({
        id: 'transaction-no-docs',
        brokerageTransactionDocuments: [],
      });
      const buyerUser = createTestUser({ id: 'buyer-user-123' });
      const agentUser = createTestUser({ id: 'agent-user-123' });
      const buyerParty = createTestParty({
        userId: 'buyer-user-123',
        partyType: PartyType.BUYER,
      });
      const agentParty = createTestParty({
        userId: 'agent-user-123',
        partyType: PartyType.BUYER_AGENT,
        id: 'agent-party-123',
      });

      mockTransactionClient.findOne.mockResolvedValue({ transaction });
      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [buyerParty, agentParty],
      });
      mockUserClient.findOne
        .mockResolvedValueOnce({ user: buyerUser })
        .mockResolvedValueOnce({ user: agentUser });
      mockDocumentClient.findByIds.mockResolvedValue({
        documents: [],
      } as any);

      const hashedId = Buffer.from(
        'buyerId:buyer-user-123+transactionId:transaction-no-docs',
      ).toString('base64');

      const response = await agreementService.findOne(hashedId);

      expect(mockDocumentClient.findByIds).toHaveBeenCalledWith([]);
      expect(response.documents).toBeDefined();
      expect(response.documents).toHaveLength(0);
    });

    it('should handle document not found in documents response', async () => {
      const transaction = createTestTransaction({
        id: 'transaction-missing-doc',
        brokerageTransactionDocuments: [
          {
            id: 'tx-doc-1',
            documentId: 'doc-uuid-1',
            brokerageTransactionId: 'transaction-missing-doc',
          },
          {
            id: 'tx-doc-2',
            documentId: 'doc-uuid-missing',
            brokerageTransactionId: 'transaction-missing-doc',
          },
        ] as any,
      });
      const buyerUser = createTestUser({ id: 'buyer-user-123' });
      const agentUser = createTestUser({ id: 'agent-user-123' });
      const buyerParty = createTestParty({
        userId: 'buyer-user-123',
        partyType: PartyType.BUYER,
      });
      const agentParty = createTestParty({
        userId: 'agent-user-123',
        partyType: PartyType.BUYER_AGENT,
        id: 'agent-party-123',
      });

      mockTransactionClient.findOne.mockResolvedValue({ transaction });
      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [buyerParty, agentParty],
      });
      mockUserClient.findOne
        .mockResolvedValueOnce({ user: buyerUser })
        .mockResolvedValueOnce({ user: agentUser });
      // One missing document
      mockDocumentClient.findByIds.mockResolvedValue({
        documents: [
          { id: 'doc-uuid-1', documentPages: 7, documentName: 'BAA' },
        ],
      } as any);

      const hashedId = Buffer.from(
        'buyerId:buyer-user-123+transactionId:transaction-missing-doc',
      ).toString('base64');

      const response = await agreementService.findOne(hashedId);

      // Verify response includes both documents, but missing one has undefined pageCount
      expect(response.documents).toHaveLength(2);
      expect(response.documents[0].pageCount).toBe(7);
      expect(response.documents[1].pageCount).toBeUndefined();
    });
  });

  // ============================================================================
  // Tests: DocuSign Integration
  // ============================================================================

  describe('initiateBuyerSigning()', () => {
    it('should initiate buyer signing session using existing envelope', async () => {
      const buyerId = 'buyer-user-123';
      const transactionId = 'transaction-456';
      const existingEnvelopeId = 'existing-envelope-789';
      // Hash format: buyerId:xxx+transactionId:xxx encoded in base64
      const hash = Buffer.from(
        `buyerId:${buyerId}+transactionId:${transactionId}`,
      ).toString('base64');

      // Mock buyer lookup
      mockUserClient.findOne.mockResolvedValue({
        user: {
          id: buyerId,
          email: 'buyer@example.com',
          firstName: 'John',
          lastName: 'Doe',
        } as any,
      });

      // Mock transaction with existing envelope
      mockTransactionClient.findOne.mockResolvedValue({
        transaction: {
          id: transactionId,
          envelopeId: existingEnvelopeId,
        } as any,
      });

      const sessionResponse = {
        signingUrl: 'https://docusign.com/session/abc123',
        expiresAt: new Date(),
      };

      mockDocusignService.createSigningSessionForEnvelope.mockResolvedValue(
        sessionResponse,
      );

      const result = await agreementService.initiateBuyerSigning(
        hash,
        'https://example.com/return',
      );

      expect(result).toEqual({
        signingUrl: sessionResponse.signingUrl,
        envelopeId: existingEnvelopeId,
        expiresAt: sessionResponse.expiresAt,
      });
      expect(
        mockDocusignService.createSigningSessionForEnvelope,
      ).toHaveBeenCalledWith(
        expect.objectContaining({
          envelopeId: existingEnvelopeId,
          signerEmail: 'buyer@example.com',
          signerName: 'John Doe',
          signerClientUserId: `buyer-${buyerId}`,
        }),
      );
    });

    it('should throw error if transaction has no envelope', async () => {
      const buyerId = 'buyer-user-no-env';
      const transactionId = 'transaction-no-envelope';
      const hash = Buffer.from(
        `buyerId:${buyerId}+transactionId:${transactionId}`,
      ).toString('base64');

      // Mock buyer lookup
      mockUserClient.findOne.mockResolvedValue({
        user: {
          id: buyerId,
          email: 'buyer@example.com',
          firstName: 'John',
          lastName: 'Doe',
        } as any,
      });

      // Mock transaction without envelope
      mockTransactionClient.findOne.mockResolvedValue({
        transaction: {
          id: transactionId,
          envelopeId: null,
        } as any,
      });

      await expect(
        agreementService.initiateBuyerSigning(
          hash,
          'https://example.com/return',
        ),
      ).rejects.toThrow('has no envelope');
    });

    it('should throw error for invalid hash', async () => {
      await expect(
        agreementService.initiateBuyerSigning(
          'invalid-hash',
          'https://example.com/return',
        ),
      ).rejects.toThrow('Invalid or malformed agreement hash');
    });
  });

  describe('initiateAgentSigning()', () => {
    it('should initiate agent signing session using existing envelope', async () => {
      const mockUser = createTestUser({
        id: 'agent-user-id',
        firstName: 'Jane',
        lastName: 'Agent',
        email: 'agent@example.com',
      });
      mockAuthContextService.getUser.mockReturnValue(mockUser);

      // agreementId is the transactionId (UUID) as returned by findAll()
      const transactionId = '5b3f4a01-2a9f-4635-9ac6-f79c62b68b93';
      const existingEnvelopeId = 'existing-envelope-123';

      // Mock transaction with existing envelope
      mockTransactionClient.findOne.mockResolvedValue({
        transaction: {
          id: transactionId,
          envelopeId: existingEnvelopeId,
        },
      } as any);

      // Mock parties for IDOR check
      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [
          createTestParty({
            id: 'agent-party-id',
            userId: 'agent-user-id',
            partyType: PartyType.BUYER_AGENT,
          }),
        ],
      });

      const sessionResponse = {
        signingUrl: 'https://docusign.com/session/xyz789',
        expiresAt: new Date(),
      };

      mockDocusignService.createSigningSessionForEnvelope.mockResolvedValue(
        sessionResponse as any,
      );

      const result = await agreementService.initiateAgentSigning(
        transactionId,
        'https://example.com/return',
        'BUYER_AGENCY_AGREEMENT',
      );

      expect(result).toEqual({
        signingUrl: sessionResponse.signingUrl,
        envelopeId: existingEnvelopeId,
        expiresAt: sessionResponse.expiresAt,
      });
      expect(mockTransactionClient.findOne).toHaveBeenCalledWith(transactionId);

      // Document and document signer creation now happens in create(), not here
      expect(
        mockDocumentTypeClient.findByDocumentTypeCode,
      ).not.toHaveBeenCalled();
      expect(
        mockDocumentTemplateClient.findByDocumentTypeCode,
      ).not.toHaveBeenCalled();
      expect(mockDocumentClient.create).not.toHaveBeenCalled();
      expect(mockDocumentSignerClient.create).not.toHaveBeenCalled();

      // Should use existing envelope, not create new one
      expect(
        mockDocusignService.createSigningSessionForEnvelope,
      ).toHaveBeenCalledWith(
        expect.objectContaining({
          envelopeId: existingEnvelopeId,
          signerEmail: 'agent@example.com',
          signerName: 'Jane Agent',
        }),
      );
      expect(
        mockDocusignService.createEmbeddedSigningSession,
      ).not.toHaveBeenCalled();
    });

    it('should throw error if transaction has no envelope', async () => {
      const mockUser = createTestUser({
        id: 'agent-user-id',
        firstName: 'Jane',
        lastName: 'Agent',
        email: 'agent@example.com',
      });
      mockAuthContextService.getUser.mockReturnValue(mockUser);

      const transactionId = '5b3f4a01-2a9f-4635-9ac6-f79c62b68b93';

      // Mock transaction WITHOUT envelope
      mockTransactionClient.findOne.mockResolvedValue({
        transaction: {
          id: transactionId,
          envelopeId: null,
        },
      } as any);

      // Mock parties for IDOR check
      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [
          createTestParty({
            id: 'agent-party-id',
            userId: 'agent-user-id',
            partyType: PartyType.BUYER_AGENT,
          }),
        ],
      });

      await expect(
        agreementService.initiateAgentSigning(
          transactionId,
          'https://example.com/return',
          'BUYER_AGENCY_AGREEMENT',
        ),
      ).rejects.toThrow('has no envelope');
    });

    it('should throw ConflictException when agent profile is missing firstName', async () => {
      const mockUserWithoutFirstName = createTestUser({
        id: 'agent-user-id',
        firstName: undefined,
        lastName: 'Agent',
        email: 'agent@example.com',
      });
      mockAuthContextService.getUser.mockReturnValue(mockUserWithoutFirstName);

      const transactionId = '5b3f4a01-2a9f-4635-9ac6-f79c62b68b93';

      await expect(
        agreementService.initiateAgentSigning(
          transactionId,
          'https://example.com/return',
          'BUYER_AGENCY_AGREEMENT',
        ),
      ).rejects.toThrow(ConflictException);
      await expect(
        agreementService.initiateAgentSigning(
          transactionId,
          'https://example.com/return',
          'BUYER_AGENCY_AGREEMENT',
        ),
      ).rejects.toThrow(
        'Agent profile is incomplete. Please complete your profile with first and last name before signing agreements.',
      );
    });

    it('should throw ConflictException when agent profile is missing lastName', async () => {
      const mockUserWithoutLastName = createTestUser({
        id: 'agent-user-id',
        firstName: 'Jane',
        lastName: undefined,
        email: 'agent@example.com',
      });
      mockAuthContextService.getUser.mockReturnValue(mockUserWithoutLastName);

      const transactionId = '5b3f4a01-2a9f-4635-9ac6-f79c62b68b93';

      await expect(
        agreementService.initiateAgentSigning(
          transactionId,
          'https://example.com/return',
          'BUYER_AGENCY_AGREEMENT',
        ),
      ).rejects.toThrow(ConflictException);
      await expect(
        agreementService.initiateAgentSigning(
          transactionId,
          'https://example.com/return',
          'BUYER_AGENCY_AGREEMENT',
        ),
      ).rejects.toThrow(
        'Agent profile is incomplete. Please complete your profile with first and last name before signing agreements.',
      );
    });

    it('should throw ForbiddenException when agent tries to sign another agent transaction', async () => {
      // Set up authenticated user as Agent B
      const agentBUser = createTestUser({
        id: 'agent-b-user-id',
        firstName: 'Agent',
        lastName: 'B',
        email: 'agent-b@example.com',
      });
      mockAuthContextService.getUser.mockReturnValue(agentBUser);

      const transactionId = '5b3f4a01-2a9f-4635-9ac6-f79c62b68b93';
      const existingEnvelopeId = 'existing-envelope-123';

      // Mock transaction with existing envelope
      mockTransactionClient.findOne.mockResolvedValue({
        transaction: {
          id: transactionId,
          envelopeId: existingEnvelopeId,
        },
      } as any);

      // Set up parties where Agent A owns the transaction
      const buyerParty = createTestParty({
        id: 'buyer-party-123',
        userId: 'buyer-user-123',
        partyType: PartyType.BUYER,
      });
      const agentAParty = createTestParty({
        id: 'agent-a-party-789',
        userId: 'agent-a-user-id', // Different from authenticated Agent B
        partyType: PartyType.BUYER_AGENT,
      });

      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [buyerParty, agentAParty],
      });

      // Agent B should NOT be able to sign Agent A's transaction
      await expect(
        agreementService.initiateAgentSigning(
          transactionId,
          'https://example.com/return',
          'BUYER_AGENCY_AGREEMENT',
        ),
      ).rejects.toThrow(ForbiddenException);
      await expect(
        agreementService.initiateAgentSigning(
          transactionId,
          'https://example.com/return',
          'BUYER_AGENCY_AGREEMENT',
        ),
      ).rejects.toThrow('Not authorized to access this transaction');
    });

    it('should allow agent to sign their own transaction', async () => {
      // Set up authenticated user as the agent who owns the transaction
      const agentUser = createTestUser({
        id: 'agent-user-id',
        firstName: 'Jane',
        lastName: 'Agent',
        email: 'agent@example.com',
      });
      mockAuthContextService.getUser.mockReturnValue(agentUser);

      const transactionId = '5b3f4a01-2a9f-4635-9ac6-f79c62b68b93';
      const existingEnvelopeId = 'existing-envelope-123';

      // Mock transaction with existing envelope
      mockTransactionClient.findOne.mockResolvedValue({
        transaction: {
          id: transactionId,
          envelopeId: existingEnvelopeId,
        },
      } as any);

      // Set up parties where the authenticated agent owns the transaction
      const buyerParty = createTestParty({
        id: 'buyer-party-123',
        userId: 'buyer-user-123',
        partyType: PartyType.BUYER,
      });
      const agentParty = createTestParty({
        id: 'agent-party-789',
        userId: 'agent-user-id', // Same as authenticated user
        partyType: PartyType.BUYER_AGENT,
      });

      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [buyerParty, agentParty],
      });

      const sessionResponse = {
        signingUrl: 'https://docusign.com/session/xyz789',
        expiresAt: new Date(),
      };

      mockDocusignService.createSigningSessionForEnvelope.mockResolvedValue(
        sessionResponse as any,
      );

      // Should succeed without throwing ForbiddenException
      const result = await agreementService.initiateAgentSigning(
        transactionId,
        'https://example.com/return',
        'BUYER_AGENCY_AGREEMENT',
      );

      expect(result.signingUrl).toBe(sessionResponse.signingUrl);
      expect(result.envelopeId).toBe(existingEnvelopeId);
    });
  });

  // ============================================================================
  // Tests: sendLinks()
  // ============================================================================

  describe('sendLinks()', () => {
    const transactionId = 'test-transaction-123';

    it('should send emails to all buyers with unique URLs', async () => {
      const buyerParty = createTestParty({
        id: 'buyer-party-123',
        userId: 'buyer-user-123',
        partyType: PartyType.BUYER,
      });
      const coBuyerParty = createTestParty({
        id: 'cobuyer-party-456',
        userId: 'cobuyer-user-456',
        partyType: PartyType.COBUYER,
      });
      const agentParty = createTestParty({
        id: 'agent-party-789',
        userId: 'agent-user-789',
        partyType: PartyType.BUYER_AGENT,
      });

      const buyerUser = createTestUser({
        id: 'buyer-user-123',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
      });
      const coBuyerUser = createTestUser({
        id: 'cobuyer-user-456',
        firstName: 'Jane',
        lastName: 'Smith',
        email: 'jane.smith@example.com',
      });
      const agentUser = createTestUser({
        id: 'agent-user-789',
        firstName: 'Agent',
        lastName: 'Smith',
        email: 'agent@example.com',
      });

      mockAuthContextService.getUser.mockReturnValue(agentUser);
      mockConfigService.getAppUrl.mockReturnValue('http://buyer.example.com');

      mockTransactionClient.findOne.mockResolvedValue({
        transaction: createTestTransaction({ id: transactionId }),
      });
      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [buyerParty, coBuyerParty, agentParty],
      });
      mockUserClient.findOne.mockImplementation((id: string) => {
        if (id === 'buyer-user-123')
          return Promise.resolve({ user: buyerUser });
        if (id === 'cobuyer-user-456')
          return Promise.resolve({ user: coBuyerUser });
        if (id === 'agent-user-789')
          return Promise.resolve({ user: agentUser });
        return Promise.reject(new Error('User not found'));
      });
      mockEmailClient.sendTemplatedEmail.mockResolvedValue({
        status: 200,
      } as any);

      const deliveries = [
        { partyId: 'buyer-party-123', sendEmail: true, sendSms: false },
        { partyId: 'cobuyer-party-456', sendEmail: true, sendSms: false },
      ];

      await agreementService.sendLinks(transactionId, deliveries);

      // Verify email was sent to both buyers
      expect(mockEmailClient.sendTemplatedEmail).toHaveBeenCalledTimes(2);

      // Verify first call was for primary buyer
      expect(mockEmailClient.sendTemplatedEmail).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          recipient: expect.objectContaining({
            emailAddress: 'john.doe@example.com',
          }),
        }),
      );

      // Verify second call was for co-buyer
      expect(mockEmailClient.sendTemplatedEmail).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          recipient: expect.objectContaining({
            emailAddress: 'jane.smith@example.com',
          }),
        }),
      );
    });

    it('should skip email when sendEmail is false', async () => {
      const buyerParty = createTestParty({
        id: 'buyer-party-123',
        userId: 'buyer-user-123',
        partyType: PartyType.BUYER,
      });
      const agentParty = createTestParty({
        id: 'agent-party-789',
        userId: 'agent-user-789',
        partyType: PartyType.BUYER_AGENT,
      });

      const buyerUser = createTestUser({
        id: 'buyer-user-123',
        email: 'john.doe@example.com',
      });
      const agentUser = createTestUser({
        id: 'agent-user-789',
        email: 'agent@example.com',
      });

      mockAuthContextService.getUser.mockReturnValue(agentUser);
      mockTransactionClient.findOne.mockResolvedValue({
        transaction: createTestTransaction({ id: transactionId }),
      });
      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [buyerParty, agentParty],
      });
      mockUserClient.findOne.mockImplementation((id: string) => {
        if (id === 'buyer-user-123')
          return Promise.resolve({ user: buyerUser });
        if (id === 'agent-user-789')
          return Promise.resolve({ user: agentUser });
        return Promise.reject(new Error('User not found'));
      });

      const deliveries = [
        { partyId: 'buyer-party-123', sendEmail: false, sendSms: false },
      ];

      await agreementService.sendLinks(transactionId, deliveries);

      // Verify no email was sent
      expect(mockEmailClient.sendTemplatedEmail).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException when email fails', async () => {
      const buyerParty = createTestParty({
        id: 'buyer-party-123',
        userId: 'buyer-user-123',
        partyType: PartyType.BUYER,
      });
      const agentParty = createTestParty({
        id: 'agent-party-789',
        userId: 'agent-user-789',
        partyType: PartyType.BUYER_AGENT,
      });

      const buyerUser = createTestUser({
        id: 'buyer-user-123',
        email: 'john.doe@example.com',
      });
      const agentUser = createTestUser({
        id: 'agent-user-789',
        email: 'agent@example.com',
      });

      mockTransactionClient.findOne.mockResolvedValue({
        transaction: createTestTransaction({ id: transactionId }),
      });
      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [buyerParty, agentParty],
      });
      mockUserClient.findOne.mockImplementation((id: string) => {
        if (id === 'buyer-user-123')
          return Promise.resolve({ user: buyerUser });
        if (id === 'agent-user-789')
          return Promise.resolve({ user: agentUser });
        return Promise.reject(new Error('User not found'));
      });
      mockEmailClient.sendTemplatedEmail.mockRejectedValue(
        new Error('SMTP connection failed'),
      );

      const deliveries = [
        { partyId: 'buyer-party-123', sendEmail: true, sendSms: false },
      ];

      await expect(
        agreementService.sendLinks(transactionId, deliveries),
      ).rejects.toThrow(BadRequestException);
      await expect(
        agreementService.sendLinks(transactionId, deliveries),
      ).rejects.toThrow('Failed to send links to: john.doe@example.com');
    });

    it('should continue processing other buyers after one fails', async () => {
      const buyerParty = createTestParty({
        id: 'buyer-party-123',
        userId: 'buyer-user-123',
        partyType: PartyType.BUYER,
      });
      const coBuyerParty = createTestParty({
        id: 'cobuyer-party-456',
        userId: 'cobuyer-user-456',
        partyType: PartyType.COBUYER,
      });
      const agentParty = createTestParty({
        id: 'agent-party-789',
        userId: 'agent-user-789',
        partyType: PartyType.BUYER_AGENT,
      });

      const buyerUser = createTestUser({
        id: 'buyer-user-123',
        email: 'john.doe@example.com',
      });
      const coBuyerUser = createTestUser({
        id: 'cobuyer-user-456',
        email: 'jane.smith@example.com',
      });
      const agentUser = createTestUser({
        id: 'agent-user-789',
        email: 'agent@example.com',
      });

      mockTransactionClient.findOne.mockResolvedValue({
        transaction: createTestTransaction({ id: transactionId }),
      });
      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [buyerParty, coBuyerParty, agentParty],
      });
      mockUserClient.findOne.mockImplementation((id: string) => {
        if (id === 'buyer-user-123')
          return Promise.resolve({ user: buyerUser });
        if (id === 'cobuyer-user-456')
          return Promise.resolve({ user: coBuyerUser });
        if (id === 'agent-user-789')
          return Promise.resolve({ user: agentUser });
        return Promise.reject(new Error('User not found'));
      });

      // First call fails, second succeeds
      mockEmailClient.sendTemplatedEmail
        .mockRejectedValueOnce(new Error('First email failed'))
        .mockResolvedValueOnce({ status: 200 } as any);

      const deliveries = [
        { partyId: 'buyer-party-123', sendEmail: true, sendSms: false },
        { partyId: 'cobuyer-party-456', sendEmail: true, sendSms: false },
      ];

      // Should throw because one failed
      await expect(
        agreementService.sendLinks(transactionId, deliveries),
      ).rejects.toThrow(BadRequestException);

      // But both emails should have been attempted
      expect(mockEmailClient.sendTemplatedEmail).toHaveBeenCalledTimes(2);
    });

    it('should throw BadRequestException when agent not found', async () => {
      const buyerParty = createTestParty({
        id: 'buyer-party-123',
        partyType: PartyType.BUYER,
      });

      mockTransactionClient.findOne.mockResolvedValue({
        transaction: createTestTransaction({ id: transactionId }),
      });
      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [buyerParty], // No agent party
      });

      const deliveries = [
        { partyId: 'buyer-party-123', sendEmail: true, sendSms: false },
      ];

      await expect(
        agreementService.sendLinks(transactionId, deliveries),
      ).rejects.toThrow(BadRequestException);
      await expect(
        agreementService.sendLinks(transactionId, deliveries),
      ).rejects.toThrow('Buyer agent not found');
    });

    it('should generate email URLs with userId in hash (not partyId)', async () => {
      const buyerParty = createTestParty({
        id: 'buyer-party-id-not-in-url',
        userId: 'buyer-user-id-should-be-in-url',
        partyType: PartyType.BUYER,
      });
      const agentParty = createTestParty({
        id: 'agent-party-789',
        userId: 'agent-user-789',
        partyType: PartyType.BUYER_AGENT,
      });

      const buyerUser = createTestUser({
        id: 'buyer-user-id-should-be-in-url',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
      });
      const agentUser = createTestUser({
        id: 'agent-user-789',
        firstName: 'Agent',
        lastName: 'Smith',
        email: 'agent@example.com',
      });

      mockTransactionClient.findOne.mockResolvedValue({
        transaction: createTestTransaction({ id: transactionId }),
      });
      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [buyerParty, agentParty],
      });
      mockUserClient.findOne.mockImplementation((id: string) => {
        if (id === 'buyer-user-id-should-be-in-url')
          return Promise.resolve({ user: buyerUser });
        if (id === 'agent-user-789')
          return Promise.resolve({ user: agentUser });
        return Promise.reject(new Error('User not found'));
      });
      mockEmailClient.sendTemplatedEmail.mockResolvedValue({
        status: 200,
      } as any);

      const deliveries = [
        {
          partyId: 'buyer-party-id-not-in-url',
          sendEmail: true,
          sendSms: false,
        },
      ];

      await agreementService.sendLinks(transactionId, deliveries);

      // Capture the URL sent in the email
      expect(mockEmailClient.sendTemplatedEmail).toHaveBeenCalledTimes(1);
      const emailCall = mockEmailClient.sendTemplatedEmail.mock
        .calls[0][0] as any;
      const url = emailCall.data.url as string;

      // Extract the hash from the URL (after /#/)
      const hashMatch = url.match(/\/#\/(.+)$/);
      expect(hashMatch).toBeTruthy();
      const hash = hashMatch![1];

      // Decode and verify it contains userId, not partyId
      const decodedHash = unhash(hash);
      expect(decodedHash).toContain('buyerId:buyer-user-id-should-be-in-url');
      expect(decodedHash).not.toContain('buyer-party-id-not-in-url');
      expect(decodedHash).toContain(`transactionId:${transactionId}`);
    });

    it('should throw BadRequestException when agent profile is missing firstName', async () => {
      const buyerParty = createTestParty({
        id: 'buyer-party-123',
        userId: 'buyer-user-123',
        partyType: PartyType.BUYER,
      });
      const agentParty = createTestParty({
        id: 'agent-party-789',
        userId: 'agent-user-789',
        partyType: PartyType.BUYER_AGENT,
      });

      const agentUserWithoutFirstName = createTestUser({
        id: 'agent-user-789',
        firstName: undefined,
        lastName: 'Smith',
        email: 'agent@example.com',
      });

      mockTransactionClient.findOne.mockResolvedValue({
        transaction: createTestTransaction({ id: transactionId }),
      });
      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [buyerParty, agentParty],
      });
      mockUserClient.findOne.mockImplementation((id: string) => {
        if (id === 'agent-user-789')
          return Promise.resolve({ user: agentUserWithoutFirstName });
        return Promise.reject(new Error('User not found'));
      });

      const deliveries = [
        { partyId: 'buyer-party-123', sendEmail: true, sendSms: false },
      ];

      await expect(
        agreementService.sendLinks(transactionId, deliveries),
      ).rejects.toThrow(BadRequestException);
      await expect(
        agreementService.sendLinks(transactionId, deliveries),
      ).rejects.toThrow(
        'Agent profile is incomplete. Please complete your profile with first and last name before sending links.',
      );
    });

    it('should throw BadRequestException when agent profile is missing lastName', async () => {
      const buyerParty = createTestParty({
        id: 'buyer-party-123',
        userId: 'buyer-user-123',
        partyType: PartyType.BUYER,
      });
      const agentParty = createTestParty({
        id: 'agent-party-789',
        userId: 'agent-user-789',
        partyType: PartyType.BUYER_AGENT,
      });

      const agentUserWithoutLastName = createTestUser({
        id: 'agent-user-789',
        firstName: 'Agent',
        lastName: undefined,
        email: 'agent@example.com',
      });

      mockTransactionClient.findOne.mockResolvedValue({
        transaction: createTestTransaction({ id: transactionId }),
      });
      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [buyerParty, agentParty],
      });
      mockUserClient.findOne.mockImplementation((id: string) => {
        if (id === 'agent-user-789')
          return Promise.resolve({ user: agentUserWithoutLastName });
        return Promise.reject(new Error('User not found'));
      });

      const deliveries = [
        { partyId: 'buyer-party-123', sendEmail: true, sendSms: false },
      ];

      await expect(
        agreementService.sendLinks(transactionId, deliveries),
      ).rejects.toThrow(BadRequestException);
      await expect(
        agreementService.sendLinks(transactionId, deliveries),
      ).rejects.toThrow(
        'Agent profile is incomplete. Please complete your profile with first and last name before sending links.',
      );
    });

    it('should send SMS successfully when sendSms is true', async () => {
      const buyerParty = createTestParty({
        id: 'buyer-party-123',
        userId: 'buyer-user-123',
        partyType: PartyType.BUYER,
      });
      const agentParty = createTestParty({
        id: 'agent-party-789',
        userId: 'agent-user-789',
        partyType: PartyType.BUYER_AGENT,
      });

      const buyerUser = createTestUser({
        id: 'buyer-user-123',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        phone: '+15035551234',
      });
      const agentUser = createTestUser({
        id: 'agent-user-789',
        firstName: 'Agent',
        lastName: 'Smith',
        email: 'agent@example.com',
        phone: '+15035559999',
      });

      mockTransactionClient.findOne.mockResolvedValue({
        transaction: createTestTransaction({ id: transactionId }),
      });
      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [buyerParty, agentParty],
      });
      mockUserClient.findOne.mockImplementation((id: string) => {
        if (id === 'buyer-user-123')
          return Promise.resolve({ user: buyerUser });
        if (id === 'agent-user-789')
          return Promise.resolve({ user: agentUser });
        return Promise.reject(new Error('User not found'));
      });
      mockSmsClient.sendSmsTemplate.mockResolvedValue({
        status: 200,
      } as any);

      const deliveries = [
        { partyId: 'buyer-party-123', sendEmail: false, sendSms: true },
      ];

      await agreementService.sendLinks(transactionId, deliveries);

      // Verify SMS was sent
      expect(mockSmsClient.sendSmsTemplate).toHaveBeenCalledTimes(1);
      expect(mockSmsClient.sendSmsTemplate).toHaveBeenCalledWith(
        expect.objectContaining({
          recipient: expect.objectContaining({
            firstName: 'John',
            lastName: 'Doe',
            phone: '+15035551234',
            partyId: 'buyer-party-123',
          }),
          sender: expect.objectContaining({
            firstName: 'Agent',
            lastName: 'Smith',
            phone: '+15035559999',
          }),
          template: 'BUYER_ARRIVE_APP_LINK',
          data: expect.objectContaining({
            url: expect.stringContaining('/#/'),
          }),
        }),
      );

      // Verify email was NOT sent
      expect(mockEmailClient.sendTemplatedEmail).not.toHaveBeenCalled();
    });

    it('should send both email and SMS when both are true', async () => {
      const buyerParty = createTestParty({
        id: 'buyer-party-123',
        userId: 'buyer-user-123',
        partyType: PartyType.BUYER,
      });
      const agentParty = createTestParty({
        id: 'agent-party-789',
        userId: 'agent-user-789',
        partyType: PartyType.BUYER_AGENT,
      });

      const buyerUser = createTestUser({
        id: 'buyer-user-123',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        phone: '+15035551234',
      });
      const agentUser = createTestUser({
        id: 'agent-user-789',
        firstName: 'Agent',
        lastName: 'Smith',
        email: 'agent@example.com',
        phone: '+15035559999',
      });

      mockTransactionClient.findOne.mockResolvedValue({
        transaction: createTestTransaction({ id: transactionId }),
      });
      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [buyerParty, agentParty],
      });
      mockUserClient.findOne.mockImplementation((id: string) => {
        if (id === 'buyer-user-123')
          return Promise.resolve({ user: buyerUser });
        if (id === 'agent-user-789')
          return Promise.resolve({ user: agentUser });
        return Promise.reject(new Error('User not found'));
      });
      mockEmailClient.sendTemplatedEmail.mockResolvedValue({
        status: 200,
      } as any);
      mockSmsClient.sendSmsTemplate.mockResolvedValue({
        status: 200,
      } as any);

      const deliveries = [
        { partyId: 'buyer-party-123', sendEmail: true, sendSms: true },
      ];

      await agreementService.sendLinks(transactionId, deliveries);

      // Verify both email and SMS were sent
      expect(mockEmailClient.sendTemplatedEmail).toHaveBeenCalledTimes(1);
      expect(mockSmsClient.sendSmsTemplate).toHaveBeenCalledTimes(1);
    });

    it('should skip SMS when buyer has no phone number', async () => {
      const buyerParty = createTestParty({
        id: 'buyer-party-123',
        userId: 'buyer-user-123',
        partyType: PartyType.BUYER,
      });
      const agentParty = createTestParty({
        id: 'agent-party-789',
        userId: 'agent-user-789',
        partyType: PartyType.BUYER_AGENT,
      });

      const buyerUserWithoutPhone = createTestUser({
        id: 'buyer-user-123',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        phone: undefined, // No phone number
      });
      const agentUser = createTestUser({
        id: 'agent-user-789',
        firstName: 'Agent',
        lastName: 'Smith',
        email: 'agent@example.com',
        phone: '+15035559999',
      });

      mockTransactionClient.findOne.mockResolvedValue({
        transaction: createTestTransaction({ id: transactionId }),
      });
      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [buyerParty, agentParty],
      });
      mockUserClient.findOne.mockImplementation((id: string) => {
        if (id === 'buyer-user-123')
          return Promise.resolve({ user: buyerUserWithoutPhone });
        if (id === 'agent-user-789')
          return Promise.resolve({ user: agentUser });
        return Promise.reject(new Error('User not found'));
      });

      const deliveries = [
        { partyId: 'buyer-party-123', sendEmail: false, sendSms: true },
      ];

      // Should complete without error (just logs a warning)
      await agreementService.sendLinks(transactionId, deliveries);

      // Verify SMS was NOT sent due to missing phone
      expect(mockSmsClient.sendSmsTemplate).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException when SMS fails', async () => {
      const buyerParty = createTestParty({
        id: 'buyer-party-123',
        userId: 'buyer-user-123',
        partyType: PartyType.BUYER,
      });
      const agentParty = createTestParty({
        id: 'agent-party-789',
        userId: 'agent-user-789',
        partyType: PartyType.BUYER_AGENT,
      });

      const buyerUser = createTestUser({
        id: 'buyer-user-123',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        phone: '+15035551234',
      });
      const agentUser = createTestUser({
        id: 'agent-user-789',
        firstName: 'Agent',
        lastName: 'Smith',
        email: 'agent@example.com',
        phone: '+15035559999',
      });

      mockTransactionClient.findOne.mockResolvedValue({
        transaction: createTestTransaction({ id: transactionId }),
      });
      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [buyerParty, agentParty],
      });
      mockUserClient.findOne.mockImplementation((id: string) => {
        if (id === 'buyer-user-123')
          return Promise.resolve({ user: buyerUser });
        if (id === 'agent-user-789')
          return Promise.resolve({ user: agentUser });
        return Promise.reject(new Error('User not found'));
      });
      mockSmsClient.sendSmsTemplate.mockRejectedValue(
        new Error('Twilio API error'),
      );

      const deliveries = [
        { partyId: 'buyer-party-123', sendEmail: false, sendSms: true },
      ];

      await expect(
        agreementService.sendLinks(transactionId, deliveries),
      ).rejects.toThrow(BadRequestException);
      await expect(
        agreementService.sendLinks(transactionId, deliveries),
      ).rejects.toThrow('Failed to send links to: +15035551234');
    });

    it('should continue processing other buyers after SMS failure', async () => {
      const buyerParty = createTestParty({
        id: 'buyer-party-123',
        userId: 'buyer-user-123',
        partyType: PartyType.BUYER,
      });
      const coBuyerParty = createTestParty({
        id: 'cobuyer-party-456',
        userId: 'cobuyer-user-456',
        partyType: PartyType.COBUYER,
      });
      const agentParty = createTestParty({
        id: 'agent-party-789',
        userId: 'agent-user-789',
        partyType: PartyType.BUYER_AGENT,
      });

      const buyerUser = createTestUser({
        id: 'buyer-user-123',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        phone: '+15035551234',
      });
      const coBuyerUser = createTestUser({
        id: 'cobuyer-user-456',
        firstName: 'Jane',
        lastName: 'Smith',
        email: 'jane.smith@example.com',
        phone: '+15035555678',
      });
      const agentUser = createTestUser({
        id: 'agent-user-789',
        firstName: 'Agent',
        lastName: 'Smith',
        email: 'agent@example.com',
        phone: '+15035559999',
      });

      mockTransactionClient.findOne.mockResolvedValue({
        transaction: createTestTransaction({ id: transactionId }),
      });
      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [buyerParty, coBuyerParty, agentParty],
      });
      mockUserClient.findOne.mockImplementation((id: string) => {
        if (id === 'buyer-user-123')
          return Promise.resolve({ user: buyerUser });
        if (id === 'cobuyer-user-456')
          return Promise.resolve({ user: coBuyerUser });
        if (id === 'agent-user-789')
          return Promise.resolve({ user: agentUser });
        return Promise.reject(new Error('User not found'));
      });

      // First SMS fails, second succeeds
      mockSmsClient.sendSmsTemplate
        .mockRejectedValueOnce(new Error('First SMS failed'))
        .mockResolvedValueOnce({ status: 200 } as any);

      const deliveries = [
        { partyId: 'buyer-party-123', sendEmail: false, sendSms: true },
        { partyId: 'cobuyer-party-456', sendEmail: false, sendSms: true },
      ];

      // Should throw because one failed
      await expect(
        agreementService.sendLinks(transactionId, deliveries),
      ).rejects.toThrow(BadRequestException);

      // But both SMS should have been attempted
      expect(mockSmsClient.sendSmsTemplate).toHaveBeenCalledTimes(2);
    });

    it('should handle mixed email success and SMS failure', async () => {
      const buyerParty = createTestParty({
        id: 'buyer-party-123',
        userId: 'buyer-user-123',
        partyType: PartyType.BUYER,
      });
      const agentParty = createTestParty({
        id: 'agent-party-789',
        userId: 'agent-user-789',
        partyType: PartyType.BUYER_AGENT,
      });

      const buyerUser = createTestUser({
        id: 'buyer-user-123',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        phone: '+15035551234',
      });
      const agentUser = createTestUser({
        id: 'agent-user-789',
        firstName: 'Agent',
        lastName: 'Smith',
        email: 'agent@example.com',
        phone: '+15035559999',
      });

      mockTransactionClient.findOne.mockResolvedValue({
        transaction: createTestTransaction({ id: transactionId }),
      });
      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [buyerParty, agentParty],
      });
      mockUserClient.findOne.mockImplementation((id: string) => {
        if (id === 'buyer-user-123')
          return Promise.resolve({ user: buyerUser });
        if (id === 'agent-user-789')
          return Promise.resolve({ user: agentUser });
        return Promise.reject(new Error('User not found'));
      });

      // Email succeeds, SMS fails
      mockEmailClient.sendTemplatedEmail.mockResolvedValue({
        status: 200,
      } as any);
      mockSmsClient.sendSmsTemplate.mockRejectedValue(
        new Error('SMS delivery failed'),
      );

      const deliveries = [
        { partyId: 'buyer-party-123', sendEmail: true, sendSms: true },
      ];

      // Should throw because SMS failed
      await expect(
        agreementService.sendLinks(transactionId, deliveries),
      ).rejects.toThrow(BadRequestException);

      // Verify email was still sent successfully
      expect(mockEmailClient.sendTemplatedEmail).toHaveBeenCalledTimes(1);
      // Verify SMS was attempted
      expect(mockSmsClient.sendSmsTemplate).toHaveBeenCalledTimes(1);
    });

    it('should throw ForbiddenException when agent tries to send links for another agent transaction', async () => {
      // Set up authenticated user as Agent B
      const agentBUser = createTestUser({
        id: 'agent-b-user-id',
        firstName: 'Agent',
        lastName: 'B',
        email: 'agent-b@example.com',
      });
      mockAuthContextService.getUser.mockReturnValue(agentBUser);

      // Set up parties where Agent A owns the transaction
      const buyerParty = createTestParty({
        id: 'buyer-party-123',
        userId: 'buyer-user-123',
        partyType: PartyType.BUYER,
      });
      const agentAParty = createTestParty({
        id: 'agent-a-party-789',
        userId: 'agent-a-user-id', // Different from authenticated Agent B
        partyType: PartyType.BUYER_AGENT,
      });

      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [buyerParty, agentAParty],
      });

      const deliveries = [
        { partyId: 'buyer-party-123', sendEmail: true, sendSms: false },
      ];

      // Agent B should NOT be able to send links for Agent A's transaction
      await expect(
        agreementService.sendLinks(transactionId, deliveries),
      ).rejects.toThrow(ForbiddenException);
      await expect(
        agreementService.sendLinks(transactionId, deliveries),
      ).rejects.toThrow('Not authorized to access this transaction');
    });

    it('should allow agent to send links for their own transaction', async () => {
      // Set up authenticated user as the agent who owns the transaction
      const agentUser = createTestUser({
        id: 'agent-user-789',
        firstName: 'Agent',
        lastName: 'Smith',
        email: 'agent@example.com',
      });
      mockAuthContextService.getUser.mockReturnValue(agentUser);

      const buyerParty = createTestParty({
        id: 'buyer-party-123',
        userId: 'buyer-user-123',
        partyType: PartyType.BUYER,
      });
      const agentParty = createTestParty({
        id: 'agent-party-789',
        userId: 'agent-user-789', // Same as authenticated user
        partyType: PartyType.BUYER_AGENT,
      });

      const buyerUser = createTestUser({
        id: 'buyer-user-123',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
      });

      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [buyerParty, agentParty],
      });
      mockUserClient.findOne.mockImplementation((id: string) => {
        if (id === 'buyer-user-123')
          return Promise.resolve({ user: buyerUser });
        if (id === 'agent-user-789')
          return Promise.resolve({ user: agentUser });
        return Promise.reject(new Error('User not found'));
      });
      mockEmailClient.sendTemplatedEmail.mockResolvedValue({
        status: 200,
      } as any);

      const deliveries = [
        { partyId: 'buyer-party-123', sendEmail: true, sendSms: false },
      ];

      // Should succeed without throwing ForbiddenException
      await expect(
        agreementService.sendLinks(transactionId, deliveries),
      ).resolves.not.toThrow();
    });

    it('should send SMS to multiple buyers with unique URLs', async () => {
      const buyerParty = createTestParty({
        id: 'buyer-party-123',
        userId: 'buyer-user-123',
        partyType: PartyType.BUYER,
      });
      const coBuyerParty = createTestParty({
        id: 'cobuyer-party-456',
        userId: 'cobuyer-user-456',
        partyType: PartyType.COBUYER,
      });
      const agentParty = createTestParty({
        id: 'agent-party-789',
        userId: 'agent-user-789',
        partyType: PartyType.BUYER_AGENT,
      });

      const buyerUser = createTestUser({
        id: 'buyer-user-123',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        phone: '+15035551234',
      });
      const coBuyerUser = createTestUser({
        id: 'cobuyer-user-456',
        firstName: 'Jane',
        lastName: 'Smith',
        email: 'jane.smith@example.com',
        phone: '+15035555678',
      });
      const agentUser = createTestUser({
        id: 'agent-user-789',
        firstName: 'Agent',
        lastName: 'Smith',
        email: 'agent@example.com',
        phone: '+15035559999',
      });

      mockTransactionClient.findOne.mockResolvedValue({
        transaction: createTestTransaction({ id: transactionId }),
      });
      mockPartyClient.findByTransactionId.mockResolvedValue({
        parties: [buyerParty, coBuyerParty, agentParty],
      });
      mockUserClient.findOne.mockImplementation((id: string) => {
        if (id === 'buyer-user-123')
          return Promise.resolve({ user: buyerUser });
        if (id === 'cobuyer-user-456')
          return Promise.resolve({ user: coBuyerUser });
        if (id === 'agent-user-789')
          return Promise.resolve({ user: agentUser });
        return Promise.reject(new Error('User not found'));
      });
      mockSmsClient.sendSmsTemplate.mockResolvedValue({
        status: 200,
      } as any);

      const deliveries = [
        { partyId: 'buyer-party-123', sendEmail: false, sendSms: true },
        { partyId: 'cobuyer-party-456', sendEmail: false, sendSms: true },
      ];

      await agreementService.sendLinks(transactionId, deliveries);

      // Verify SMS was sent to both buyers
      expect(mockSmsClient.sendSmsTemplate).toHaveBeenCalledTimes(2);

      // Verify first call was for primary buyer
      expect(mockSmsClient.sendSmsTemplate).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          recipient: expect.objectContaining({
            phone: '+15035551234',
          }),
        }),
      );

      // Verify second call was for co-buyer
      expect(mockSmsClient.sendSmsTemplate).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          recipient: expect.objectContaining({
            phone: '+15035555678',
          }),
        }),
      );

      // Verify URLs are different (contain different userId hashes)
      const firstCall = mockSmsClient.sendSmsTemplate.mock.calls[0][0] as any;
      const secondCall = mockSmsClient.sendSmsTemplate.mock.calls[1][0] as any;
      expect(firstCall.data.url).not.toBe(secondCall.data.url);
    });
  });
});
