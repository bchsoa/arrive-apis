import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { OfficesService } from './offices.service';
import { OfficeEntity } from './entities/office.entity';
import { OfficeConverter } from './converters/office.converter';

describe('OfficesService', () => {
  let service: OfficesService;

  const mockRepository = {
    find: jest.fn(),
    findOne: jest.fn(),
  };

  const mockOfficeConverter = {
    convertToModel: jest.fn(),
    convertManyToModels: jest.fn(),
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
          provide: OfficeConverter,
          useValue: mockOfficeConverter,
        },
      ],
    }).compile();

    service = module.get<OfficesService>(OfficesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
