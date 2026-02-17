import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ClientsService } from './clients.service';
import { ClientEntity } from './entities/client.entity';
import { ClientTransactionEntity } from '../client-transactions/entities/client-transaction.entity';
import { GetClientsResponse } from '@hsoa/hsoa-api-consumer';
import { ClientConverter } from './converter/clients.converter';
import { AuthContextService } from '@hsoa/hsoa-library-auth';

describe('ClientsService', () => {
  let service: ClientsService;
  let repo: Repository<ClientEntity>;

  const mockRepo = {
    find: jest.fn(),
    save: jest.fn(),
  };

  const mockTransactionRepo = {
    find: jest.fn(),
    save: jest.fn(),
  };

  const mockAuthContextService = {
    getUser: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ClientsService,
        {
          provide: getRepositoryToken(ClientEntity),
          useValue: mockRepo,
        },
        {
          provide: getRepositoryToken(ClientTransactionEntity),
          useValue: mockTransactionRepo,
        },
        {
          provide: AuthContextService,
          useValue: mockAuthContextService,
        },
        {
          provide: ClientConverter,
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

    service = module.get<ClientsService>(ClientsService);
    repo = module.get<Repository<ClientEntity>>(
      getRepositoryToken(ClientEntity),
    );
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('findAll should return GetClientsResponse with converted clients', async () => {
    const entity = Object.assign(new ClientEntity(), {
      id: '1',
      user_id: 'user1',
    });

    mockRepo.find.mockResolvedValueOnce([entity]);

    const result = await service.findAll();

    expect(repo).toBeDefined();
    expect(mockRepo.find).toHaveBeenCalled();
    expect(result).toBeInstanceOf(GetClientsResponse);
    expect(result.clients).toHaveLength(1);
  });
});
