import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ClientTransactionsService } from './client-transactions.service';
import { ClientTransactionEntity } from './entities/client-transaction.entity';
import { ClientTransactionConverter } from './converter/client-transactions.converter';
import { AuthContextService } from '@hsoa/hsoa-library-auth';

describe('ClientTransactionsService', () => {
  let service: ClientTransactionsService;

  const mockRepo = {
    find: jest.fn(),
    save: jest.fn(),
    existsBy: jest.fn(),
  };

  const mockAuthContextService = {
    getUser: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ClientTransactionsService,
        {
          provide: getRepositoryToken(ClientTransactionEntity),
          useValue: mockRepo,
        },
        {
          provide: AuthContextService,
          useValue: mockAuthContextService,
        },
        {
          provide: ClientTransactionConverter,
          useValue: {
            // eslint-disable-next-line @typescript-eslint/no-unsafe-return
            convertToModel: jest.fn().mockImplementation((entity) => entity),
            convertManyToModels: jest
              .fn()
              // eslint-disable-next-line @typescript-eslint/no-unsafe-return
              .mockImplementation((entities) => entities),
          },
        },
      ],
    }).compile();

    service = module.get<ClientTransactionsService>(ClientTransactionsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
