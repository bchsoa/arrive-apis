import { Test, TestingModule } from '@nestjs/testing';
import { ClientsController } from './clients.controller';
import { ClientsService } from './clients.service';
import { GetClientsResponse } from '@hsoa/hsoa-api-consumer';

describe('ClientsController', () => {
  let controller: ClientsController;
  let service: ClientsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ClientsController],
      providers: [
        {
          provide: ClientsService,
          useValue: {
            findAll: jest.fn(),
            save: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<ClientsController>(ClientsController);
    service = module.get<ClientsService>(ClientsService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findAll', () => {
    it('should return an array of clients', async () => {
      const result = new GetClientsResponse();
      result.clients = [
        {
          id: '1',
          userId: 'user1',
          createdAt: new Date(),
          updatedAt: new Date(),
          deleted: false,
          deletedAt: undefined,
        },
        {
          id: '2',
          userId: 'user2',
          createdAt: new Date(),
          updatedAt: new Date(),
          deleted: false,
          deletedAt: undefined,
        },
      ];

      const findAllSpy = jest
        .spyOn(service, 'findAll')
        .mockResolvedValue(result);

      const response = await controller.findAll();

      expect(response).toBe(result);
      expect(findAllSpy).toHaveBeenCalled();
      expect(response.clients).toHaveLength(2);
      expect(response.clients[0].id).toBe('1');
      expect(response.clients[0].userId).toBe('user1');
    });
  });
});
