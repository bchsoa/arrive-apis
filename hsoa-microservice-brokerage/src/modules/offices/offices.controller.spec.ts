import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { OfficesController } from './offices.controller';
import { OfficesService } from './offices.service';
import { OfficeEntity } from './entities/office.entity';
import { OfficeConverter } from './converters/office.converter';

describe('OfficesController', () => {
  let controller: OfficesController;

  const mockRepository = {
    find: jest.fn(),
    findAll: jest.fn(),
  };

  const mockOfficeConverter = {
    convertToModel: jest.fn(),
    convertManyToModels: jest.fn(),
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
          provide: OfficeConverter,
          useValue: mockOfficeConverter,
        },
      ],
    }).compile();

    controller = module.get<OfficesController>(OfficesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
