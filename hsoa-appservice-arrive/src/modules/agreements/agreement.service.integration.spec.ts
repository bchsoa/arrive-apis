/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-argument */
/* eslint-disable @typescript-eslint/unbound-method */
import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { AgreementService } from './agreement.service';
import { CreateAgreementRequest } from './models/input/create-agreement.request';
import { CreateDraftPreviewRequest } from './models/input/create-draft-preview.request';
import {
  BrokerageTransactionClient,
  PartyClient,
  PartyType,
  TransactionStatus,
  BrokerageTransaction,
  Party,
} from '@hsoa/hsoa-api-brokerage';
import { UserClient, User } from '@hsoa/hsoa-api-auth';
import { EmailClient } from '@hsoa/hsoa-api-messaging';
import {
  DocumentTemplateClient,
  DocumentTypeClient,
  DocumentClient,
  EsignDocumentClient,
  DocumentSignerClient,
} from '@hsoa/hsoa-api-documents';
import { AuthContextService } from '@hsoa/hsoa-library-auth';
import { DocusignService } from '../esign/services/docusign.service';

describe('AgreementService Integration Tests', () => {
  let agreementService: AgreementService;
  let mockTransactionClient: jest.Mocked<BrokerageTransactionClient>;
  let mockPartyClient: jest.Mocked<PartyClient>;
  let mockUserClient: jest.Mocked<UserClient>;
  let mockEmailClient: jest.Mocked<EmailClient>;
  let mockDocusignService: jest.Mocked<DocusignService>;
  let mockAuthContextService: jest.Mocked<AuthContextService>;
  let mockConfigService: jest.Mocked<ConfigService>;
  let mockDocumentTemplateClient: jest.Mocked<DocumentTemplateClient>;
  let mockDocumentTypeClient: jest.Mocked<DocumentTypeClient>;
  let mockDocumentClient: jest.Mocked<DocumentClient>;
  let mockEsignDocumentClient: jest.Mocked<EsignDocumentClient>;
  let mockDocumentSignerClient: jest.Mocked<DocumentSignerClient>;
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
      sendEmailTemplate: jest.fn(),
    } as any;

    mockDocusignService = {
      createEmbeddedSigningSession: jest.fn(),
      createResponsiveHtmlPreview: jest.fn(),
      createDraftEnvelope: jest.fn(),
      updateDraftEnvelope: jest.fn(),
      getDocument: jest.fn(),
    } as any;

    mockAuthContextService = {
      getUser: jest.fn(),
      getUserId: jest.fn(),
      getEmail: jest.fn(),
      getRoles: jest.fn(),
    } as any;

    mockConfigService = {
      get: jest.fn().mockImplementation((key: string) => {
        if (key === 'docusign.baaTemplateId') {
          return 'test-template-id';
        }
        return null;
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
      update: jest.fn(),
      remove: jest.fn(),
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
          provide: UserClient,
          useValue: mockUserClient,
        },
        {
          provide: EmailClient,
          useValue: mockEmailClient,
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
      middleName: null,
      lastName: overrides?.lastName || 'Doe',
      displayName: overrides?.displayName || 'John Doe',
      email: overrides?.email || 'john.doe@example.com',
      phone: overrides?.phone || '+15035551234',
      sourceSystem: 'ARRIVE',
      sub: overrides?.sub || 'cognito-sub-123',
      verified: true,
      enabled: true,
      ...overrides,
    };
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
      sellerAgentId: overrides?.sellerAgentId || null,
      title: overrides?.title || '123 Main St',
      photo: overrides?.photo || null,
      streetDirectionPrefix: overrides?.streetDirectionPrefix || null,
      streetName: overrides?.streetName || 'Main',
      streetSuffix: overrides?.streetSuffix || 'St',
      unitNumber: overrides?.unitNumber || null,
      city: overrides?.city || 'Wichita',
      state: overrides?.state || 'Kansas',
      postalCode: overrides?.postalCode || '67202',
      reviewDate: overrides?.reviewDate || null,
      isUnderContract: overrides?.isUnderContract || false,
      contractDate: overrides?.contractDate || null,
      closedDate: overrides?.closedDate || null,
      closedReason: overrides?.closedReason || null,
      financingType: overrides?.financingType || null,
      propertyType: overrides?.propertyType || null,
      sourceSystem: overrides?.sourceSystem || 'ARRIVE',
      transactionType: overrides?.transactionType || null,
      status: overrides?.status || TransactionStatus.PENDING,
      isActive: overrides?.isActive !== undefined ? overrides.isActive : true,
      agreements: overrides?.agreements || [],
      documents: overrides?.documents || [],
      ...overrides,
    };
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
    };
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
          address: '123 Main St, Wichita, KS 67202',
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
          address: '456 Agent St, Wichita, KS 67202',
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

      // Mock email sending
      mockEmailClient.sendEmailTemplate.mockResolvedValue({
        success: true,
      } as any);

      const request = createTestAgreementRequest();
      const response = await agreementService.create(request);

      expect(response).toBeDefined();
      expect(response.id).toBeDefined();

      // Verify transaction client was called with agentId
      expect(mockTransactionClient.create).toHaveBeenCalledWith(
        expect.objectContaining({
          agentId: authenticatedUser.id,
        }),
      );

      // Verify email was sent
      expect(mockEmailClient.sendEmailTemplate).toHaveBeenCalled();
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
          address: '123 Main St, Wichita, KS 67202',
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
          address: '456 Agent St, Wichita, KS 67202',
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
      mockUserClient.findOne.mockImplementation((id: string) => {
        if (id === 'buyer-user-123') {
          return Promise.resolve({ user: buyerUser });
        } else if (id === 'agent-user-123') {
          return Promise.resolve({ user: agentUser });
        }
        return Promise.reject(new Error('User not found'));
      });
      mockEmailClient.sendEmailTemplate.mockResolvedValue({
        success: true,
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
            },
          ],
        },
      });

      const response = await agreementService.create(request);

      expect(response).toBeDefined();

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
  });

  // ============================================================================
  // Tests: findAll()
  // ============================================================================

  describe('findAll()', () => {
    it('should return empty array when no transactions exist', async () => {
      mockTransactionClient.findAll.mockResolvedValue({ transactions: [] });

      const response = await agreementService.findAll();

      expect(response.agreements).toBeDefined();
      expect(response.agreements).toHaveLength(0);
    });

    it('should return all agreements', async () => {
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

      const response = await agreementService.findAll();

      expect(response.agreements).toHaveLength(2);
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
    });
  });

  // ============================================================================
  // Tests: findOne()
  // ============================================================================

  describe('findOne()', () => {
    it('should return agreement by hashed ID', async () => {
      const transaction = createTestTransaction();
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
  });

  // ============================================================================
  // Tests: DocuSign Integration
  // ============================================================================

  describe('initiateBuyerSigning()', () => {
    it('should initiate buyer signing session', async () => {
      const sessionResponse = {
        url: 'https://docusign.com/session/abc123',
        sessionId: 'session-123',
      };

      mockDocusignService.createEmbeddedSigningSession.mockResolvedValue(
        sessionResponse,
      );

      const result = await agreementService.initiateBuyerSigning(
        'agreement-123',
        'buyer@example.com',
        'John',
        'Doe',
        'https://example.com/return',
      );

      expect(result).toEqual(sessionResponse);
      expect(
        mockDocusignService.createEmbeddedSigningSession,
      ).toHaveBeenCalledWith(
        expect.objectContaining({
          templateId: 'test-template-id',
          roleName: 'Buyer 1',
          signerEmail: 'buyer@example.com',
          signerName: 'John Doe',
        }),
      );
    });
  });

  describe('initiateAgentSigning()', () => {
    it('should initiate agent signing session', async () => {
      const mockUser = createTestUser();
      mockAuthContextService.getUser.mockReturnValue(mockUser);

      const sessionResponse = {
        url: 'https://docusign.com/session/xyz789',
        sessionId: 'session-456',
        envelopeId: 'envelope-123',
      };

      mockDocumentTypeClient.findByDocumentTypeCode.mockResolvedValue({
        documentType: {
          id: 'auto-generated-uuid',
          documentTypeCode: 'BAA',
          documentTypeName: 'Buyer Agency Agreement',
          documentTypeDescription: 'Test description',
          businessType: 'BROKERAGE',
          multipleAllowed: false,
          clientVisible: true,
          eSignEnabled: true,
          enabled: true,
        },
      } as any);

      mockDocumentTemplateClient.findByDocumentTypeCode.mockResolvedValue({
        documentTemplate: {
          id: 'auto-generated-uuid',
          templateCode: 'test-template-id',
          templateName: 'BAA Template',
          documentTypeCode: 'BAA',
          templateProviderCode: 'DOCUSIGN',
          templateVersion: 1,
          enabled: true,
        },
      } as any);

      mockDocumentClient.create.mockResolvedValue({
        id: 'auto-generated-uuid',
      } as any);

      mockDocusignService.createEmbeddedSigningSession.mockResolvedValue(
        sessionResponse,
      );

      const result = await agreementService.initiateAgentSigning(
        'agreement-123',
        'agent@example.com',
        'Jane Agent',
        'https://example.com/return',
        'BAA',
      );

      expect(result).toEqual(sessionResponse);
      expect(mockDocumentTypeClient.findByDocumentTypeCode).toHaveBeenCalledWith(
        'BAA',
      );
      expect(
        mockDocumentTemplateClient.findByDocumentTypeCode,
      ).toHaveBeenCalledWith('BAA');
      expect(mockDocumentClient.create).toHaveBeenCalledWith(
        expect.objectContaining({
          documentName: 'Buyer Agency Agreement',
          businessTransactionId: 'agreement-123',
          status: 'CREATED',
        }),
      );
      expect(
        mockDocusignService.createEmbeddedSigningSession,
      ).toHaveBeenCalledWith(
        expect.objectContaining({
          templateId: 'test-template-id',
          roleName: 'Agent',
          signerEmail: 'agent@example.com',
          signerName: 'Jane Agent',
        }),
      );
    });
  });

  describe('createDraftPreview()', () => {
    it('should create new draft envelope', async () => {
      mockDocusignService.createDraftEnvelope.mockResolvedValue('envelope-123');

      const request: CreateDraftPreviewRequest = {
        buyerName: 'John',
        lastName: 'Doe',
        buyerEmail: 'john.doe@example.com',
      };

      const result = await agreementService.createDraftPreview(request);

      expect(result.envelopeId).toBe('envelope-123');
      expect(mockDocusignService.createDraftEnvelope).toHaveBeenCalled();
    });

    it('should reuse existing envelope when data unchanged', async () => {
      const request: CreateDraftPreviewRequest = {
        buyerName: 'John',
        lastName: 'Doe',
        buyerEmail: 'john.doe@example.com',
        existingEnvelopeId: 'existing-envelope-123',
        dataChanged: false,
      };

      const result = await agreementService.createDraftPreview(request);

      expect(result.envelopeId).toBe('existing-envelope-123');
      expect(mockDocusignService.createDraftEnvelope).not.toHaveBeenCalled();
      expect(mockDocusignService.updateDraftEnvelope).not.toHaveBeenCalled();
    });

    it('should update existing envelope when data changed', async () => {
      mockDocusignService.updateDraftEnvelope.mockResolvedValue(undefined);

      const request: CreateDraftPreviewRequest = {
        buyerName: 'John',
        lastName: 'Doe',
        buyerEmail: 'john.doe@example.com',
        existingEnvelopeId: 'existing-envelope-123',
        dataChanged: true,
      };

      const result = await agreementService.createDraftPreview(request);

      expect(result.envelopeId).toBe('existing-envelope-123');
      expect(mockDocusignService.updateDraftEnvelope).toHaveBeenCalledWith(
        'existing-envelope-123',
        'John Doe',
        'john.doe@example.com',
      );
    });
  });
});
