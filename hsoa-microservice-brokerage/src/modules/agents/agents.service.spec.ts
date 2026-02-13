import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { AgentsService } from './agents.service';
import { AgentEntity } from './entities/agent.entity';
import { AgentLicenseEntity } from './entities/agent-license.entity';
import { AgentPreferencesEntity } from './entities/agent-preferences.entity';
import {
  AgentCommunicationPreference,
  CreateAgentRequest,
} from '@hsoa/hsoa-api-brokerage';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import { AgentConverter } from './converters/agent.converter';

describe('AgentsService', () => {
  let service: AgentsService;
  let agentRepository: jest.Mocked<Repository<AgentEntity>>;
  let dataSource: { transaction: jest.Mock };
  let mockLoggerService: jest.Mocked<LoggerService>;
  let mockAgentConverter: jest.Mocked<Partial<AgentConverter>>;

  beforeEach(async () => {
    dataSource = { transaction: jest.fn() };

    mockLoggerService = {
      log: jest.fn(),
      error: jest.fn(),
      warn: jest.fn(),
      debug: jest.fn(),
    } as any;

    mockAgentConverter = {
      convertToModel: jest.fn(),
      convertManyToModels: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AgentsService,
        {
          provide: getRepositoryToken(AgentEntity),
          useValue: {
            findOne: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(AgentLicenseEntity),
          useValue: {
            findOne: jest.fn(),
          },
        },
        {
          provide: DataSource,
          useValue: dataSource,
        },
        {
          provide: LoggerService,
          useValue: mockLoggerService,
        },
        {
          provide: AgentConverter,
          useValue: mockAgentConverter,
        },
      ],
    }).compile();

    service = module.get(AgentsService);
    agentRepository = module.get(getRepositoryToken(AgentEntity));
  });

  describe('create', () => {
    it('uses existing preferences when request has no preference fields', async () => {
      const existingPreferences = {
        commissionPercentage: 2.5,
        communicationPreference: AgentCommunicationPreference.BUYER,
        flatFeeCommission: 150,
      } as AgentPreferencesEntity;
      const existingAgent = {
        id: 'agent-1',
        userId: 'user-1',
        preferences: existingPreferences,
      } as AgentEntity;

      agentRepository.findOne.mockResolvedValue(existingAgent);

      const license = {
        licenseNumber: 'LIC-123',
        licenseState: 'OR',
        agent: { id: existingAgent.id },
      } as AgentLicenseEntity;

      const entityManager = {
        save: jest.fn().mockImplementation((entity) => Promise.resolve(entity)),
        findOne: jest.fn().mockResolvedValue(license),
      } as unknown as EntityManager;

      dataSource.transaction.mockImplementation(
        (callback: (manager: EntityManager) => unknown) =>
          Promise.resolve(callback(entityManager)),
      );

      const request: CreateAgentRequest = {
        userId: existingAgent.userId,
        createdBy: 'system',
        licenseNumber: 'LIC-999',
        licenseState: 'CA',
      };

      const result = await service.create(request);

      expect(entityManager.findOne).toHaveBeenCalledWith(AgentLicenseEntity, {
        where: { agent: { id: existingAgent.id } },
      });
      expect(entityManager.findOne).not.toHaveBeenCalledWith(
        AgentPreferencesEntity,
        expect.anything(),
      );
      // CreateAgentResponse only contains id, not preferences
      expect(result.id).toBe('agent-1');
    });

    it('saves updated preferences when request includes preference fields', async () => {
      const existingPreferences = {
        commissionPercentage: 2.5,
        communicationPreference: AgentCommunicationPreference.BUYER,
        flatFeeCommission: 150,
      } as AgentPreferencesEntity;
      const existingAgent = {
        id: 'agent-1',
        userId: 'user-1',
        preferences: existingPreferences,
      } as AgentEntity;

      agentRepository.findOne.mockResolvedValue(existingAgent);

      const license = {
        licenseNumber: 'LIC-123',
        licenseState: 'OR',
        agent: { id: existingAgent.id },
      } as AgentLicenseEntity;

      const entityManager = {
        save: jest.fn().mockImplementation((entity) => Promise.resolve(entity)),
        findOne: jest.fn().mockImplementation((entity: unknown) => {
          if (entity === AgentLicenseEntity) {
            return Promise.resolve(license);
          }
          if (entity === AgentPreferencesEntity) {
            return Promise.resolve(existingPreferences);
          }
          return Promise.resolve(null);
        }),
      } as unknown as EntityManager;

      dataSource.transaction.mockImplementation(
        (callback: (manager: EntityManager) => unknown) =>
          Promise.resolve(callback(entityManager)),
      );

      const request: CreateAgentRequest = {
        userId: existingAgent.userId,
        createdBy: 'system',
        commissionPercentage: 3.0,
        communicationPreference: AgentCommunicationPreference.AGENT,
        flatFeeCommission: 225,
      };

      const result = await service.create(request);

      // Verify preferences were saved with correct values
      expect(entityManager.save).toHaveBeenCalledWith(
        expect.objectContaining({
          commissionPercentage: 3.0,
          communicationPreference: AgentCommunicationPreference.AGENT,
          flatFeeCommission: 225,
        }),
      );
      // CreateAgentResponse only contains id
      expect(result.id).toBe('agent-1');
    });

    it('creates preferences for a new agent', async () => {
      agentRepository.findOne.mockResolvedValue(null);

      const entityManager = {
        save: jest.fn().mockImplementation((entity) => {
          if (entity instanceof AgentEntity) {
            entity.id = 'agent-2';
          }
          return Promise.resolve(entity);
        }),
        findOne: jest.fn().mockResolvedValue(null),
      } as unknown as EntityManager;

      dataSource.transaction.mockImplementation(
        (callback: (manager: EntityManager) => unknown) =>
          Promise.resolve(callback(entityManager)),
      );

      const request: CreateAgentRequest = {
        userId: 'user-2',
        createdBy: 'system',
        commissionPercentage: 1.75,
        communicationPreference: AgentCommunicationPreference.BUYER,
        flatFeeCommission: 350,
      };

      const result = await service.create(request);

      // Verify agent was created with correct ID
      expect(result.id).toBe('agent-2');
      // Verify preferences were saved
      expect(entityManager.save).toHaveBeenCalledWith(
        expect.objectContaining({
          commissionPercentage: 1.75,
          communicationPreference: AgentCommunicationPreference.BUYER,
          flatFeeCommission: 350,
        }),
      );
    });
  });

  describe('findByUserId', () => {
    it('returns preferences-based commission fields', async () => {
      const agent = {
        id: 'agent-3',
        userId: 'user-3',
        company: { id: 'company-3' },
        preferences: {
          commissionPercentage: 2.25,
          communicationPreference: AgentCommunicationPreference.AGENT,
          flatFeeCommission: 400,
        },
        license: {
          licenseNumber: 'LIC-789',
          licenseState: 'TX',
        },
      } as AgentEntity;

      agentRepository.findOne.mockResolvedValue(agent);

      const convertedAgent = {
        id: 'agent-3',
        userId: 'user-3',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        phone: '',
        notes: '',
        license: { licenseNumber: 'LIC-789', licenseState: 'TX' },
        company: null,
        offices: [],
        commissionPercentage: 2.25,
        communicationPreference: AgentCommunicationPreference.AGENT,
        flatFeeCommission: 400,
      };

      mockAgentConverter.convertToModel!.mockResolvedValue(convertedAgent);

      const result = await service.findByUserId('user-3');

      expect(mockAgentConverter.convertToModel).toHaveBeenCalledWith(agent);
      expect(result?.agent.commissionPercentage).toBe(2.25);
      expect(result?.agent.communicationPreference).toBe(
        AgentCommunicationPreference.AGENT,
      );
      expect(result?.agent.flatFeeCommission).toBe(400);
      expect(result?.agent.license?.licenseNumber).toBe('LIC-789');
      expect(result?.agent.license?.licenseState).toBe('TX');
    });
  });
});
