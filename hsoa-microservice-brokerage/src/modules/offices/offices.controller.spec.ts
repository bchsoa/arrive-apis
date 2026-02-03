import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { OfficesController } from './offices.controller';
import { OfficesService } from './offices.service';
import { OfficeEntity } from './entities/office.entity';
import { AgentEntity } from '../agents/entities/agent.entity';

describe('OfficesController', () => {
  let controller: OfficesController;

  const mockRepository = {
    find: jest.fn(),
    findAll: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [OfficesController],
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

    controller = module.get<OfficesController>(OfficesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
