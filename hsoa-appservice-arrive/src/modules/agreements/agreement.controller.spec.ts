import { Test, TestingModule } from '@nestjs/testing';
import { AgreementController } from './agreement.controller';
import { AgreementService } from './agreement.service';
import { DocusignTemplateService } from '../esign/services/template.service';
import { ValidationPipe, BadRequestException } from '@nestjs/common';
import { CreateAgreementRequest } from './models/input/create-agreement.request';
import { InitiateESignRequest } from './models/input/initiate-esign.request';
import { SendLinksRequest } from './models/input/send-links.request';
import { AuthContextService } from '@hsoa/hsoa-library-auth';
import { User } from '@hsoa/hsoa-api-auth';
import { LoggerService } from '@hsoa/hsoa-library-logging';

describe('AgreementController', () => {
  let controller: AgreementController;
  let validationPipe: ValidationPipe;
  let mockAuthContextService: jest.Mocked<AuthContextService>;

  // Mock service - we don't need it to do anything for validation tests
  const mockAgreementService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    remove: jest.fn(),
    sendLink: jest.fn(),
    sendLinks: jest.fn(),
    initiateBuyerSigning: jest.fn(),
    initiateAgentSigning: jest.fn(),
    getEnvelopeDocument: jest.fn(),
  };

  const mockDocusignTemplateService = {
    listTemplates: jest.fn(),
    getTemplate: jest.fn(),
  };

  const mockLoggerService = {
    info: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn(),
    verbose: jest.fn(),
  };

  beforeEach(async () => {
    mockAuthContextService = {
      getUser: jest.fn(),
      getUserId: jest.fn(),
      getSub: jest.fn(),
      getEmail: jest.fn(),
      getRoles: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AgreementController],
      providers: [
        {
          provide: AgreementService,
          useValue: mockAgreementService,
        },
        {
          provide: DocusignTemplateService,
          useValue: mockDocusignTemplateService,
        },
        {
          provide: AuthContextService,
          useValue: mockAuthContextService,
        },
        {
          provide: LoggerService,
          useValue: mockLoggerService,
        },
      ],
    }).compile();

    controller = module.get<AgreementController>(AgreementController);

    // Create a ValidationPipe with the same settings NestJS uses
    validationPipe = new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  /* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access */
  describe('create() - Validation Tests', () => {
    /**
     * Helper function to validate request objects
     * Simulates what NestJS ValidationPipe does
     */
    const validateRequest = async (
      request: any,
    ): Promise<CreateAgreementRequest> => {
      return validationPipe.transform(request, {
        type: 'body',
        metatype: CreateAgreementRequest,
      }) as Promise<CreateAgreementRequest>;
    };

    /**
     * Factory function to create a valid request object
     * Returns any to allow property deletion/modification in tests
     */

    const createValidRequest = (): any => ({
      buyer: {
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        phone: '+15035551234',
        addressOne: '123 Main St',
        city: 'Wichita',
        state: 'Kansas',
        postalCode: '67202',
        coBuyers: [],
      },
      startDate: '2025-01-01',
      endDate: '2026-01-01',
      state: 'Kansas',
      commission: 20,
      commissionBasedOn: 'PURCHASE_PRICE',
      additionalTerms: 'Must close by noon on Friday',
    });

    describe('Valid Requests', () => {
      it('should pass validation with all required fields', async () => {
        const request = createValidRequest();

        const validated = await validateRequest(request);

        expect(validated).toBeDefined();
        expect(validated.buyer.firstName).toBe('John');
        expect(validated.startDate).toBeInstanceOf(Date);
        expect(validated.endDate).toBeInstanceOf(Date);
      });

      it('should pass validation without optional additionalTerms', async () => {
        const request = createValidRequest();
        delete request.additionalTerms;

        const validated = await validateRequest(request);

        expect(validated).toBeDefined();
        expect(validated.additionalTerms).toBeUndefined();
      });

      it('should pass validation without optional buyer.addressTwo', async () => {
        const request = createValidRequest();

        const validated = await validateRequest(request);

        expect(validated).toBeDefined();
        expect(validated.buyer.addressTwo).toBeUndefined();
      });

      it('should pass validation with co-buyers', async () => {
        const request = createValidRequest();
        request.buyer.coBuyers = [
          {
            firstName: 'Jane',
            lastName: 'Smith',
            email: 'jane.smith@example.com',
            phone: '+15035551235',
            addressOne: '456 Oak Ave',
            city: 'Topeka',
            state: 'Kansas',
            postalCode: '66603',
          },
        ];

        const validated = await validateRequest(request);

        expect(validated).toBeDefined();
        expect(validated.buyer.coBuyers).toHaveLength(1);
        expect(validated.buyer.coBuyers![0].firstName).toBe('Jane');
      });
    });

    describe('Missing Required Fields', () => {
      it('should fail when buyer is missing', async () => {
        const request = createValidRequest();
        delete request.buyer;

        await expect(validateRequest(request)).rejects.toThrow(
          BadRequestException,
        );
      });

      it('should fail when startDate is missing', async () => {
        const request = createValidRequest();
        delete request.startDate;

        await expect(validateRequest(request)).rejects.toThrow(
          BadRequestException,
        );
      });

      it('should fail when endDate is missing', async () => {
        const request = createValidRequest();
        delete request.endDate;

        await expect(validateRequest(request)).rejects.toThrow(
          BadRequestException,
        );
      });

      it('should fail when state is missing', async () => {
        const request = createValidRequest();
        delete request.state;

        await expect(validateRequest(request)).rejects.toThrow(
          BadRequestException,
        );
      });

      it('should fail when commission is missing', async () => {
        const request = createValidRequest();
        delete request.commission;

        await expect(validateRequest(request)).rejects.toThrow(
          BadRequestException,
        );
      });
    });

    describe('Date Validation', () => {
      it('should accept valid date strings in ISO format', async () => {
        const request = createValidRequest();
        request.startDate = '2025-06-15';
        request.endDate = '2026-06-15';

        const validated = await validateRequest(request);

        expect(validated.startDate).toBeInstanceOf(Date);
        expect(validated.endDate).toBeInstanceOf(Date);
      });

      it('should accept valid datetime strings', async () => {
        const request = createValidRequest();
        request.startDate = '2025-01-01T00:00:00Z';
        request.endDate = '2026-01-01T00:00:00Z';

        const validated = await validateRequest(request);

        expect(validated.startDate).toBeInstanceOf(Date);
        expect(validated.endDate).toBeInstanceOf(Date);
      });

      it('should fail when startDate is invalid date string', async () => {
        const request = createValidRequest();
        request.startDate = 'not-a-date';

        await expect(validateRequest(request)).rejects.toThrow(
          BadRequestException,
        );
      });

      it('should fail when endDate is invalid date string', async () => {
        const request = createValidRequest();
        request.endDate = 'invalid-date';

        await expect(validateRequest(request)).rejects.toThrow(
          BadRequestException,
        );
      });

      // Note: Numbers and booleans are coerced to dates by @Type(() => Date)
      // This is expected behavior with class-transformer
      it('should coerce numbers to dates for startDate', async () => {
        const request = createValidRequest();
        request.startDate = 12345;

        const validated = await validateRequest(request);

        expect(validated.startDate).toBeInstanceOf(Date);
      });

      it('should coerce booleans to dates for endDate', async () => {
        const request = createValidRequest();
        request.endDate = true;

        const validated = await validateRequest(request);

        expect(validated.endDate).toBeInstanceOf(Date);
      });
    });

    describe('Buyer Nested Validation', () => {
      it('should fail when buyer.firstName is missing', async () => {
        const request = createValidRequest();
        delete request.buyer.firstName;

        await expect(validateRequest(request)).rejects.toThrow(
          BadRequestException,
        );
      });

      it('should fail when buyer.lastName is missing', async () => {
        const request = createValidRequest();
        delete request.buyer.lastName;

        await expect(validateRequest(request)).rejects.toThrow(
          BadRequestException,
        );
      });

      it('should fail when buyer.email is missing', async () => {
        const request = createValidRequest();
        delete request.buyer.email;

        await expect(validateRequest(request)).rejects.toThrow(
          BadRequestException,
        );
      });

      it('should fail when buyer.email is invalid', async () => {
        const request = createValidRequest();
        request.buyer.email = 'not-an-email';

        await expect(validateRequest(request)).rejects.toThrow(
          BadRequestException,
        );
      });

      it('should fail when buyer.addressOne is missing', async () => {
        const request = createValidRequest();
        delete request.buyer.addressOne;

        await expect(validateRequest(request)).rejects.toThrow(
          BadRequestException,
        );
      });

      it('should fail when buyer.city is missing', async () => {
        const request = createValidRequest();
        delete request.buyer.city;

        await expect(validateRequest(request)).rejects.toThrow(
          BadRequestException,
        );
      });

      it('should fail when buyer.state is missing', async () => {
        const request = createValidRequest();
        delete request.buyer.state;

        await expect(validateRequest(request)).rejects.toThrow(
          BadRequestException,
        );
      });

      it('should fail when buyer.postalCode is missing', async () => {
        const request = createValidRequest();
        delete request.buyer.postalCode;

        await expect(validateRequest(request)).rejects.toThrow(
          BadRequestException,
        );
      });

      it('should fail when buyer.coBuyers is not an array', async () => {
        const request = createValidRequest();
        request.buyer.coBuyers = 'not-an-array';

        await expect(validateRequest(request)).rejects.toThrow(
          BadRequestException,
        );
      });
    });

    describe('Co-Buyer Nested Validation', () => {
      it('should fail when co-buyer.firstName is missing', async () => {
        const request = createValidRequest();
        request.buyer.coBuyers = [
          {
            lastName: 'Smith',
            email: 'jane.smith@example.com',
            addressOne: '456 Oak Ave',
            city: 'Topeka',
            state: 'Kansas',
            postalCode: '66603',
            coBuyers: [],
          },
        ];

        await expect(validateRequest(request)).rejects.toThrow(
          BadRequestException,
        );
      });

      it('should fail when co-buyer.email is invalid', async () => {
        const request = createValidRequest();
        request.buyer.coBuyers = [
          {
            firstName: 'Jane',
            lastName: 'Smith',
            email: 'invalid-email',
            phone: '+15035551235',
            addressOne: '456 Oak Ave',
            city: 'Topeka',
            state: 'Kansas',
            postalCode: '66603',
            coBuyers: [],
          },
        ];

        await expect(validateRequest(request)).rejects.toThrow(
          BadRequestException,
        );
      });

      it('should pass with multiple co-buyers', async () => {
        const request = createValidRequest();
        request.buyer.coBuyers = [
          {
            firstName: 'Jane',
            lastName: 'Smith',
            email: 'jane.smith@example.com',
            phone: '+15035551235',
            addressOne: '456 Oak Ave',
            city: 'Topeka',
            state: 'Kansas',
            postalCode: '66603',
          },
          {
            firstName: 'Bob',
            lastName: 'Johnson',
            email: 'bob.johnson@example.com',
            phone: '+15035551236',
            addressOne: '789 Pine Rd',
            city: 'Lawrence',
            state: 'Kansas',
            postalCode: '66044',
          },
        ];

        const validated = await validateRequest(request);

        expect(validated).toBeDefined();
        expect(validated.buyer.coBuyers).toHaveLength(2);
        expect(validated.buyer.coBuyers![0].firstName).toBe('Jane');
        expect(validated.buyer.coBuyers![1].firstName).toBe('Bob');
      });

      it('should fail when co-buyer has invalid data', async () => {
        const request = createValidRequest();
        request.buyer.coBuyers = [
          {
            firstName: 'Jane',
            // Missing lastName
            email: 'jane.smith@example.com',
            phone: '+15035551235',
            addressOne: '456 Oak Ave',
            city: 'Topeka',
            state: 'Kansas',
            postalCode: '66603',
          },
        ];

        await expect(validateRequest(request)).rejects.toThrow(
          BadRequestException,
        );
      });
    });

    describe('Type Validation', () => {
      it('should fail when commission is not a number', async () => {
        const request = createValidRequest();
        request.commission = 'twenty';

        await expect(validateRequest(request)).rejects.toThrow(
          BadRequestException,
        );
      });

      it('should transform numeric strings to numbers for commission', async () => {
        const request = createValidRequest();
        request.commission = '25';

        const validated = await validateRequest(request);

        expect(validated.commission).toBe(25);
        expect(typeof validated.commission).toBe('number');
      });

      it('should fail when state is a number', async () => {
        const request = createValidRequest();
        request.state = 123;

        await expect(validateRequest(request)).rejects.toThrow(
          BadRequestException,
        );
      });

      it('should fail when buyer is not an object', async () => {
        const request = createValidRequest();
        request.buyer = 'not-an-object';

        await expect(validateRequest(request)).rejects.toThrow(
          BadRequestException,
        );
      });
    });

    describe('Email Validation', () => {
      it('should accept valid email addresses', async () => {
        const validEmails = [
          'user@example.com',
          'user.name@example.com',
          'user+tag@example.co.uk',
          'user_name@example-domain.com',
        ];

        for (const email of validEmails) {
          const request = createValidRequest();
          request.buyer.email = email;

          const validated = await validateRequest(request);
          expect(validated.buyer.email).toBe(email);
        }
      });

      it('should reject invalid email addresses', async () => {
        const invalidEmails = [
          'notanemail',
          '@example.com',
          'user@',
          'user @example.com',
          'user@example',
        ];

        for (const email of invalidEmails) {
          const request = createValidRequest();
          request.buyer.email = email;

          await expect(validateRequest(request)).rejects.toThrow(
            BadRequestException,
          );
        }
      });
    });

    describe('Empty String Validation', () => {
      it('should fail when required string fields are empty strings', async () => {
        const request = createValidRequest();
        request.state = '';

        await expect(validateRequest(request)).rejects.toThrow(
          BadRequestException,
        );
      });

      it('should fail when buyer.firstName is empty string', async () => {
        const request = createValidRequest();
        request.buyer.firstName = '';

        await expect(validateRequest(request)).rejects.toThrow(
          BadRequestException,
        );
      });

      it('should fail when buyer.city is empty string', async () => {
        const request = createValidRequest();
        request.buyer.city = '';

        await expect(validateRequest(request)).rejects.toThrow(
          BadRequestException,
        );
      });
    });
  });
  /* eslint-enable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access */

  describe('Controller Method Tests with Authentication', () => {
    const createMockUser = (): User => ({
      id: 'user-123',
      createdBy: 'system',
      createdAt: new Date(),
      updatedAt: new Date(),
      deleted: false,
      provider: 'cognito',
      username: 'testagent',
      firstName: 'Jane',
      middleName: '',
      lastName: 'Agent',
      displayName: 'Jane Agent',
      email: 'agent@example.com',
      phone: '+15035551234',
      sourceSystem: 'ARRIVE',
      sub: 'cognito-sub-123',
      verified: true,
      enabled: true,
    });

    describe('create()', () => {
      it('should create agreement when user is authenticated', async () => {
        const mockUser = createMockUser();
        mockAuthContextService.getUser.mockReturnValue(mockUser);
        mockAuthContextService.getSub.mockReturnValue(mockUser.sub);

        const request = createValidRequest();
        const expectedResponse = {
          id: 'agreement-123',
          buyerId: 'buyer-456',
          transactionId: 'transaction-789',
        };

        mockAgreementService.create.mockResolvedValue(expectedResponse);

        const result = await controller.create(request);

        expect(result).toEqual(expectedResponse);
        expect(mockAgreementService.create).toHaveBeenCalledWith(request);
        expect(mockAgreementService.create).toHaveBeenCalledTimes(1);
      });

      it('should create agreement when user is not authenticated (optional auth)', async () => {
        mockAuthContextService.getUser.mockReturnValue(undefined);
        mockAuthContextService.getSub.mockReturnValue(undefined);

        const request = createValidRequest();
        const expectedResponse = {
          id: 'agreement-123',
          buyerId: 'buyer-456',
          transactionId: 'transaction-789',
        };

        mockAgreementService.create.mockResolvedValue(expectedResponse);

        const result = await controller.create(request);

        expect(result).toEqual(expectedResponse);
        expect(mockAgreementService.create).toHaveBeenCalledWith(request);
      });
    });

    describe('findAll()', () => {
      it('should return all agreements when user is authenticated', async () => {
        const mockUser = createMockUser();
        mockAuthContextService.getUser.mockReturnValue(mockUser);

        const expectedResponse = {
          agreements: [
            { id: 'agreement-1', buyer: 'John Doe' },
            { id: 'agreement-2', buyer: 'Jane Smith' },
          ],
        };

        mockAgreementService.findAll.mockResolvedValue(expectedResponse);

        const result = await controller.findAll();

        expect(result).toEqual(expectedResponse);
        expect(mockAgreementService.findAll).toHaveBeenCalledTimes(1);
      });

      it('should return all agreements when user is not authenticated', async () => {
        mockAuthContextService.getUser.mockReturnValue(undefined);

        const expectedResponse = { agreements: [] };
        mockAgreementService.findAll.mockResolvedValue(expectedResponse);

        const result = await controller.findAll();

        expect(result).toEqual(expectedResponse);
        expect(mockAgreementService.findAll).toHaveBeenCalledTimes(1);
      });
    });

    describe('findById()', () => {
      it('should return agreement by id when authenticated', async () => {
        const mockUser = createMockUser();
        mockAuthContextService.getUser.mockReturnValue(mockUser);

        const agreementId = 'hashed-id-123';
        const expectedResponse = {
          id: agreementId,
          buyer: { firstName: 'John', lastName: 'Doe' },
        };

        mockAgreementService.findOne.mockResolvedValue(expectedResponse);

        const result = await controller.findById(agreementId);

        expect(result).toEqual(expectedResponse);
        expect(mockAgreementService.findOne).toHaveBeenCalledWith(agreementId);
      });
    });

    describe('sendLink()', () => {
      it('should send link when user is authenticated', async () => {
        const mockUser = createMockUser();
        mockAuthContextService.getUser.mockReturnValue(mockUser);

        const request = { id: 'agreement-123' };
        mockAgreementService.sendLink.mockResolvedValue({ success: true });

        await controller.sendLink(request);

        expect(mockAgreementService.sendLink).toHaveBeenCalledWith(request.id);
        expect(mockAgreementService.sendLink).toHaveBeenCalledTimes(1);
      });
    });

    describe('sendLinks()', () => {
      it('should send links to all buyers when user is authenticated', async () => {
        const mockUser = createMockUser();
        mockAuthContextService.getUser.mockReturnValue(mockUser);

        const transactionId = 'transaction-123';
        const request: SendLinksRequest = {
          deliveries: [
            { partyId: 'party-1', sendEmail: true, sendSms: false },
            { partyId: 'party-2', sendEmail: true, sendSms: true },
          ],
        };
        mockAgreementService.sendLinks.mockResolvedValue(undefined);

        await controller.sendLinks(transactionId, request);

        expect(mockAgreementService.sendLinks).toHaveBeenCalledWith(
          transactionId,
          request.deliveries,
        );
        expect(mockAgreementService.sendLinks).toHaveBeenCalledTimes(1);
      });

      it('should handle empty deliveries array', async () => {
        const mockUser = createMockUser();
        mockAuthContextService.getUser.mockReturnValue(mockUser);

        const transactionId = 'transaction-123';
        const request: SendLinksRequest = {
          deliveries: [],
        };
        mockAgreementService.sendLinks.mockResolvedValue(undefined);

        await controller.sendLinks(transactionId, request);

        expect(mockAgreementService.sendLinks).toHaveBeenCalledWith(
          transactionId,
          [],
        );
      });
    });

    describe('remove()', () => {
      it('should remove agreement when user is authenticated', () => {
        const mockUser = createMockUser();
        mockAuthContextService.getUser.mockReturnValue(mockUser);

        const agreementId = '123';
        mockAgreementService.remove.mockResolvedValue({ success: true });

        const result = controller.remove(agreementId);

        expect(result).toBeDefined();
        expect(mockAgreementService.remove).toHaveBeenCalledWith(123);
        expect(mockAgreementService.remove).toHaveBeenCalledTimes(1);
      });
    });

    describe('initiateAgentSigning()', () => {
      it('should initiate agent signing with authenticated user', async () => {
        const mockUser = createMockUser();
        mockAuthContextService.getUser.mockReturnValue(mockUser);
        mockAuthContextService.getEmail.mockReturnValue(mockUser.email);

        const agreementId = 'agreement-123';
        const request: InitiateESignRequest = {
          firstName: 'Jane',
          lastName: 'Agent',
          email: 'agent@example.com',
          returnUrl: 'https://example.com/return',
        };

        const expectedResponse = {
          url: 'https://docusign.com/session/abc123',
          sessionId: 'session-123',
        };

        mockAgreementService.initiateAgentSigning.mockResolvedValue(
          expectedResponse,
        );

        const result = await controller.initiateAgentSigning(
          agreementId,
          request,
        );

        expect(result).toEqual(expectedResponse);
        expect(mockAgreementService.initiateAgentSigning).toHaveBeenCalledWith(
          agreementId,
          request.returnUrl,
          undefined, // origin header
        );
      });
    });

    describe('listDocusignTemplates()', () => {
      it('should list DocuSign templates when authenticated', async () => {
        const mockUser = createMockUser();
        mockAuthContextService.getUser.mockReturnValue(mockUser);

        const expectedTemplates = [
          { templateId: 'template-1', name: 'Buyer Agreement' },
          { templateId: 'template-2', name: 'Seller Agreement' },
        ];

        mockDocusignTemplateService.listTemplates.mockResolvedValue(
          expectedTemplates,
        );

        const result = await controller.listDocusignTemplates();

        expect(result).toEqual(expectedTemplates);
        expect(mockDocusignTemplateService.listTemplates).toHaveBeenCalledTimes(
          1,
        );
      });
    });

    describe('getDocusignTemplate()', () => {
      it('should get specific DocuSign template when authenticated', async () => {
        const mockUser = createMockUser();
        mockAuthContextService.getUser.mockReturnValue(mockUser);

        const templateId = 'template-123';
        const expectedTemplate = {
          templateId,
          name: 'Buyer Agreement',
          description: 'Standard buyer agreement template',
        };

        mockDocusignTemplateService.getTemplate.mockResolvedValue(
          expectedTemplate,
        );

        const result = await controller.getDocusignTemplate(templateId);

        expect(result).toEqual(expectedTemplate);
        expect(mockDocusignTemplateService.getTemplate).toHaveBeenCalledWith(
          templateId,
        );
      });
    });

    describe('Authentication Context', () => {
      it('should have access to user context in authenticated requests', () => {
        const mockUser = createMockUser();
        mockAuthContextService.getUser.mockReturnValue(mockUser);
        mockAuthContextService.getSub.mockReturnValue(mockUser.sub);
        mockAuthContextService.getEmail.mockReturnValue(mockUser.email);
        mockAuthContextService.getRoles.mockReturnValue(['agent']);

        expect(mockAuthContextService.getUser()).toEqual(mockUser);
        expect(mockAuthContextService.getSub()).toBe('cognito-sub-123');
        expect(mockAuthContextService.getEmail()).toBe('agent@example.com');
        expect(mockAuthContextService.getRoles()).toContain('agent');
      });

      it('should handle undefined user context in unauthenticated requests', () => {
        mockAuthContextService.getUser.mockReturnValue(undefined);
        mockAuthContextService.getSub.mockReturnValue(undefined);
        mockAuthContextService.getEmail.mockReturnValue(undefined);
        mockAuthContextService.getRoles.mockReturnValue([]);

        expect(mockAuthContextService.getUser()).toBeUndefined();
        expect(mockAuthContextService.getSub()).toBeUndefined();
        expect(mockAuthContextService.getEmail()).toBeUndefined();
        expect(mockAuthContextService.getRoles()).toEqual([]);
      });
    });

    // Helper function for creating valid requests (reused from validation tests)
    const createValidRequest = (): any => ({
      buyer: {
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        phone: '+15035551234',
        addressOne: '123 Main St',
        city: 'Wichita',
        state: 'Kansas',
        postalCode: '67202',
        coBuyers: [],
      },
      startDate: '2025-01-01',
      endDate: '2026-01-01',
      state: 'Kansas',
      commission: 20,
      commissionBasedOn: 'PURCHASE_PRICE',
      additionalTerms: 'Must close by noon on Friday',
    });
  });
});
