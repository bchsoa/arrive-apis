import { Test, TestingModule } from '@nestjs/testing';
import { AgreementController } from './agreement.controller';
import { AgreementService } from './agreement.service';
import { DocusignTemplateService } from './services/docusign-template.service';
import { ValidationPipe, BadRequestException } from '@nestjs/common';
import { CreateAgreementRequest } from './models/input/create-agreement.request';

describe('AgreementController', () => {
  let validationPipe: ValidationPipe;

  // Mock service - we don't need it to do anything for validation tests
  const mockAgreementService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    remove: jest.fn(),
  };

  const mockDocusignTemplateService = {
    listTemplates: jest.fn(),
    getTemplate: jest.fn(),
  };

  beforeEach(async () => {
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
      ],
    }).compile();

    // Controller is created but not directly used in these validation tests
    module.get<AgreementController>(AgreementController);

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
            coBuyers: [],
          },
        ];

        const validated = await validateRequest(request);

        expect(validated).toBeDefined();
        expect(validated.buyer.coBuyers).toHaveLength(1);
        expect(validated.buyer.coBuyers[0].firstName).toBe('Jane');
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

      it('should pass with nested co-buyers (co-buyer of co-buyer)', async () => {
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
            coBuyers: [
              {
                firstName: 'Bob',
                lastName: 'Johnson',
                email: 'bob.johnson@example.com',
                phone: '+15035551236',
                addressOne: '789 Pine Rd',
                city: 'Lawrence',
                state: 'Kansas',
                postalCode: '66044',
                coBuyers: [],
              },
            ],
          },
        ];

        const validated = await validateRequest(request);

        expect(validated).toBeDefined();
        expect(validated.buyer.coBuyers[0].coBuyers).toHaveLength(1);
        expect(validated.buyer.coBuyers[0].coBuyers[0].firstName).toBe('Bob');
      });

      it('should fail when nested co-buyer has invalid data', async () => {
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
            coBuyers: [
              {
                firstName: 'Bob',
                // Missing lastName
                email: 'bob.johnson@example.com',
                phone: '+15035551236',
                addressOne: '789 Pine Rd',
                city: 'Lawrence',
                state: 'Kansas',
                postalCode: '66044',
                coBuyers: [],
              },
            ],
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
});
