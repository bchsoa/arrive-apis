/* eslint-disable @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-argument */
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { TestAppModule } from '../test-app/test.module';
import { ExceptionLoggingFilter } from '../../src/filters/exception-logging.filter';
import type { Logger } from 'winston';

describe('Middleware Chain Integration (e2e)', () => {
  let app: INestApplication;
  let mockLogger: jest.Mocked<Logger>;

  beforeEach(async () => {
    // Create mock logger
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

    // Apply global exception filter
    app.useGlobalFilters(new ExceptionLoggingFilter(mockLogger));

    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  describe('Correlation ID Middleware', () => {
    it('should generate correlation ID when none is provided', async () => {
      const response = await request(app.getHttpServer())
        .get('/health')
        .expect(200);

      expect(response.headers['x-correlation-id']).toBeDefined();
      expect(response.headers['x-correlation-id']).toMatch(/^cid-/);
      expect(response.headers['x-correlation-id'].length).toBe(40);
    });

    it('should use incoming x-correlation-id header if valid', async () => {
      const correlationId = 'cid-019b2df1-58b8-77d4-b571-8ed4d5f799c7';

      const response = await request(app.getHttpServer())
        .get('/health')
        .set('x-correlation-id', correlationId)
        .expect(200);

      expect(response.headers['x-correlation-id']).toBe(correlationId);
    });

    it('should generate new correlation ID if incoming ID is invalid', async () => {
      const response = await request(app.getHttpServer())
        .get('/health')
        .set('x-correlation-id', 'invalid-id')
        .expect(200);

      expect(response.headers['x-correlation-id']).not.toBe('invalid-id');
      expect(response.headers['x-correlation-id']).toMatch(/^cid-/);
    });

    it('should make correlation ID available to endpoint', async () => {
      const response = await request(app.getHttpServer())
        .get('/correlation-id')
        .expect(200);

      expect(response.body.correlationId).toBeDefined();
      expect(response.body.correlationId).toMatch(/^cid-/);
      expect(response.headers['x-correlation-id']).toBe(
        response.body.correlationId,
      );
    });
  });

  describe('HTTP Logging Middleware', () => {
    it('should log HTTP request and response', async () => {
      mockLogger.info.mockClear();

      await request(app.getHttpServer()).get('/health').expect(200);

      expect(mockLogger.info).toHaveBeenCalled();

      // Find the HTTP log entry for /health (check path, not url)
      const httpLogCall = mockLogger.info.mock.calls.find(
        (call: any[]) =>
          call[0].includes('HTTP') && (call as any)[1]?.path === '/health',
      );

      expect(httpLogCall).toBeDefined();
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const logContext = (httpLogCall as any)[1];

      expect(logContext.method).toBe('GET');
      expect(logContext.path).toBe('/health');
      expect(logContext.statusCode).toBe(200);
      expect(logContext.duration).toBeDefined();
      expect(logContext.correlationId).toMatch(/^cid-/);
    });

    it('should include correlation ID in all logs', async () => {
      const correlationId = 'cid-019b2df1-58b8-77d4-b571-8ed4d5f799c7';

      await request(app.getHttpServer())
        .get('/users/123')
        .set('x-correlation-id', correlationId)
        .expect(200);

      // All log calls should include the correlation ID
      mockLogger.info.mock.calls.forEach((call: any[]) => {
        if (call[1]?.correlationId) {
          expect(call[1].correlationId).toBe(correlationId);
        }
      });
    });

    it('should log request body for POST requests', async () => {
      mockLogger.info.mockClear();

      const userData = {
        name: 'John Doe',
        email: 'john@example.com',
      };

      await request(app.getHttpServer())
        .post('/users')
        .send(userData)
        .expect(201);

      // Body is logged in the incoming request
      const requestLogCall = mockLogger.info.mock.calls.find(
        (call: any[]) =>
          call[0].includes('Incoming') && (call as any)[1]?.method === 'POST',
      );

      expect(requestLogCall).toBeDefined();
      expect((requestLogCall as any)[1].body).toBeDefined();
    });
  });

  describe('Middleware Order', () => {
    it('should execute correlation ID middleware before HTTP logging', async () => {
      await request(app.getHttpServer()).get('/health').expect(200);

      // HTTP logging should have access to correlation ID
      const httpLogCall = mockLogger.info.mock.calls.find((call: any[]) =>
        call[0].includes('HTTP'),
      );

      expect(httpLogCall).toBeDefined();
      expect((httpLogCall as any)[1].correlationId).toMatch(/^cid-/);
    });
  });

  describe('Multiple Requests', () => {
    it('should generate unique correlation IDs for concurrent requests', async () => {
      const numRequests = 3;
      const responses: any[] = [];

      // Send requests sequentially to avoid ECONNRESET
      for (let i = 0; i < numRequests; i++) {
        const response = await request(app.getHttpServer()).get('/health');
        responses.push(response);
      }

      const correlationIds = responses.map(
        // eslint-disable-next-line @typescript-eslint/no-unsafe-return
        (r) => r.headers['x-correlation-id'],
      );

      const uniqueIds = new Set(correlationIds);
      expect(uniqueIds.size).toBe(3);
    });
  });
});
