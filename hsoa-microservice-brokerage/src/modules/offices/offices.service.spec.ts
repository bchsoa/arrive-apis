import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { OfficesService } from './offices.service';
import { OfficeEntity } from './entities/office.entity';
import { AgentEntity } from '../agents/entities/agent.entity';

describe('OfficesService', () => {
  let service: OfficesService;

  const mockRepository = {
    find: jest.fn(),
    findOne: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OfficesService,
        {
          provide: getRepositoryToken(OfficeEntity),
          useValue: mockRepository,
        },
        {
          provide: getRepositoryToken(AgentEntity),
          useValue: mockRepository, // Or a specific mockAgentRepository
        },
      ],
    }).compile();

    service = module.get<OfficesService>(OfficesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
