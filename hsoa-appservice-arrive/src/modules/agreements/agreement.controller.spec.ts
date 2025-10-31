import { Test, TestingModule } from '@nestjs/testing';
import { ValidationPipe, ArgumentMetadata } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { AgreementController } from './agreement.controller';
import { AgreementService } from './agreement.service';
import { CreateBuyerRequest } from './models/input/create-buyer.request';
import { CreateAgreementRequest } from './models/input/create-agreement.request';

describe('AgreementController (unit, real service)', () => {
  let controller: AgreementController;
  let service: AgreementService;
  let validationPipe: ValidationPipe;

  beforeEach(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      controllers: [AgreementController],
      providers: [AgreementService], // real service
    }).compile();

    controller = moduleRef.get<AgreementController>(AgreementController);
    service = moduleRef.get<AgreementService>(AgreementService);

    validationPipe = new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true }, // recursively convert nested objects
    });
  });

  const validBuyer: CreateBuyerRequest = {
    firstName: 'John',
    lastName: 'Doe',
    email: 'john@doe.com',
    addressOne: '1111 1st St',
    addressTwo: 'Suite 1',
    city: 'Wichita', // required
    state: 'Kansas',
    postalCode: '67205',
    coBuyers: [], // must exist
  };

  const validRequest: CreateAgreementRequest = {
    buyer: validBuyer,
  };

  // Helper: run ValidationPipe with proper transformation
  async function validate(dto: any): Promise<CreateAgreementRequest> {
    const instance = plainToInstance(CreateAgreementRequest, dto, {
      enableImplicitConversion: true,
    });
    return (await validationPipe.transform(instance, {
      type: 'body',
      metatype: CreateAgreementRequest,
    } as ArgumentMetadata)) as CreateAgreementRequest;
  }

  describe('create()', () => {
    it('should successfully create agreement with valid request', async () => {
      const validated = await validate(validRequest);
      const result = await controller.create(validated);

      expect(result).toBeDefined();
      expect(result.buyer).toBeDefined();
      expect(result.buyer.firstName).toBe('John');
    });

    it('should reject validation when buyer is missing', async () => {
      const invalidRequest = {};
      await expect(validate(invalidRequest)).rejects.toThrow();
    });

    it('should reject validation when nested coBuyers are invalid', async () => {
      const invalidCoBuyer = {
        firstName: '',
        lastName: 'Smith',
        email: 'invalid@co.com',
        addressOne: '',
        state: 'Kansas',
        postalCode: '12345',
        coBuyers: [],
      };

      const invalidRequest = {
        buyer: {
          ...validBuyer,
          coBuyers: [invalidCoBuyer],
        },
      };

      await expect(validate(invalidRequest)).rejects.toThrow();
    });
  });
});
