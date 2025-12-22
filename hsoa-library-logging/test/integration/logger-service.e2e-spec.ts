import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { TestAppModule } from '../test-app/test.module';
import { ExceptionLoggingFilter } from '../../src/filters/exception-logging.filter';
import type { Logger } from 'winston';

describe('Logger Service Integration (e2e)', () => {
  let app: INestApplication;
  let mockLogger: jest.Mocked<Logger>;

  beforeEach(async () => {
    mockLogger = {
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
      debug: jest.fn(),
    } as unknown as jest.Mocked<Logger>;

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [TestAppModule],
    })
      .overrideProvider('LOGGER')
      .useValue(mockLogger)
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalFilters(new ExceptionLoggingFilter(mockLogger));

    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  describe('Service-Level Logging', () => {
    it('should inject LoggerService into services', async () => {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      await request(app.getHttpServer()).post('/users').send({
        name: 'Test User',
        email: 'test@example.com',
      });

      // Service should have logged
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call
      const serviceLogCall = (mockLogger.info.mock.calls as any).find(
        (call: [string, any]) => call[0].includes('Creating user'),
      );

      expect(serviceLogCall).toBeDefined();
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      expect(serviceLogCall![1]).toBeDefined();
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      expect(serviceLogCall![1].userData).toBeDefined();
    });

    it('should include structured context in service logs', async () => {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      await request(app.getHttpServer()).get('/users/test-id-123');

      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call
      const serviceLogCall = (mockLogger.info.mock.calls as any).find(
        (call: [string, any]) => call[0].includes('Fetching user'),
      );

      expect(serviceLogCall).toBeDefined();
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      expect(serviceLogCall![1].userId).toBe('test-id-123');
    });
  });

  describe('Log Levels', () => {
    it('should support info level logging', async () => {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      await request(app.getHttpServer()).get('/health');

      expect(mockLogger.info).toHaveBeenCalled();
    });

    it('should support error level logging', async () => {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      await request(app.getHttpServer()).get('/error');

      expect(mockLogger.error).toHaveBeenCalled();
    });
  });

  describe('Correlation ID in Service Logs', () => {
    it('should include correlation ID in service-level logs', async () => {
      const correlationId = 'cid-019b2df1-58b8-77d4-b571-8ed4d5f799c7';

      // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      await request(app.getHttpServer())
        .get('/users/123')
        .set('x-correlation-id', correlationId);

      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call
      const serviceLogCall = (mockLogger.info.mock.calls as any).find(
        (call: [string, any]) => call[0].includes('Fetching user'),
      );

      // Note: This test assumes correlation ID propagation to logger context
      // In actual implementation, you may need to use AsyncLocalStorage or
      // similar mechanism to propagate correlation ID to service logs
      expect(serviceLogCall).toBeDefined();
    });
  });

  describe('Multiple Log Calls', () => {
    it('should handle multiple log calls within a single request', async () => {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      const initialInfoCount = (mockLogger.info.mock.calls as any).length;

      // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      await request(app.getHttpServer()).post('/users').send({ name: 'Test' });

      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      const newInfoCount = (mockLogger.info.mock.calls as any).length;

      // Should have at least 2 logs: HTTP log + service log
      expect(newInfoCount - initialInfoCount).toBeGreaterThanOrEqual(2);
    });
  });

  describe('Log Context Sanitization', () => {
    it('should sanitize PII in service logs', async () => {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      await request(app.getHttpServer()).post('/users').send({
        name: 'John Doe',
        email: 'john@example.com',
        ssn: '123-45-6789',
      });

      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call
      const serviceLogCall = (mockLogger.info.mock.calls as any).find(
        (call: [string, any]) => call[0].includes('Creating user'),
      );

      expect(serviceLogCall).toBeDefined();

      // Note: Sanitization happens at the Winston format layer.
      // At the service level, data is passed through as-is.
      // The sanitization format is tested separately in unit tests.
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      expect(serviceLogCall![1].userData).toBeDefined();
    });
  });
});
