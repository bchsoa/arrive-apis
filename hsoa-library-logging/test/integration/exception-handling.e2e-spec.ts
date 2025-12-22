import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { TestAppModule } from '../test-app/test.module';
import { LoggerService } from '../../src/services/logger.service';
import { ExceptionLoggingFilter } from '../../src/filters/exception-logging.filter';
import type { Logger } from 'winston';

/* eslint-disable @typescript-eslint/no-unsafe-member-access */
describe('Exception Handling Integration (e2e)', () => {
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
      .overrideProvider(LoggerService)
      .useValue(mockLogger)
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalFilters(new ExceptionLoggingFilter(mockLogger));

    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  describe('HTTP Exceptions', () => {
    it('should log 500 errors with full context', async () => {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      await request(app.getHttpServer()).get('/error').expect(500);

      expect(mockLogger.error).toHaveBeenCalled();

      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const errorLogCall = (mockLogger.error.mock.calls as any)[0];
      expect(errorLogCall[0]).toContain('HTTP Exception');

      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const context = errorLogCall[1];
      expect(context.statusCode).toBe(500);
      expect(context.method).toBe('GET');
      expect(context.url).toBe('/error');
      expect(context.correlationId).toMatch(/^cid-/);
      expect(context.errorMessage).toBe('Test error');
    });

    it('should log 404 errors', async () => {
      await // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      request(app.getHttpServer()).get('/users/not-found').expect(404);

      expect(mockLogger.error).toHaveBeenCalled();

      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const errorLogCall = (mockLogger.error.mock.calls as any)[0];
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const context = errorLogCall[1];

      expect(context.statusCode).toBe(404);
      expect(context.errorMessage).toContain('not found');
    });

    it('should include correlation ID in error logs', async () => {
      const correlationId = 'cid-019b2df1-58b8-77d4-b571-8ed4d5f799c7';

      await // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      request(app.getHttpServer())
        .get('/error')
        .set('x-correlation-id', correlationId)
        .expect(500);

      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const errorLogCall = (mockLogger.error.mock.calls as any)[0];
      expect(errorLogCall[1].correlationId).toBe(correlationId);
    });
  });

  describe('Error Response Sanitization', () => {
    it('should sanitize PII in validation errors', async () => {
      await // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      request(app.getHttpServer()).get('/validation-error').expect(400);

      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const errorLogCall = (mockLogger.error.mock.calls as any)[0];
      const loggedData = JSON.stringify(errorLogCall);

      // Should not contain actual sensitive data
      expect(loggedData).not.toContain('123-45-6789');
      expect(loggedData).not.toContain('4532-1111-2222-3333');

      // Should contain redacted markers
      expect(loggedData).toContain('[REDACTED');
    });
  });

  describe('Circular Reference Handling', () => {
    it('should handle circular references in error objects gracefully', async () => {
      await // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      request(app.getHttpServer()).get('/circular-reference').expect(500);

      // Should not throw an error during logging
      expect(mockLogger.error).toHaveBeenCalled();

      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const errorLogCall = (mockLogger.error.mock.calls as any)[0];
      expect(errorLogCall).toBeDefined();

      // Should have handled the circular reference
      const loggedData = JSON.stringify(errorLogCall);
      expect(loggedData).toBeDefined();
    });
  });

  describe('Error Context', () => {
    it('should include request context in error logs', async () => {
      await // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      request(app.getHttpServer())
        .get('/error')
        .set('User-Agent', 'test-agent')
        .expect(500);

      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const errorLogCall = (mockLogger.error.mock.calls as any)[0];
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const context = errorLogCall[1];

      expect(context.method).toBe('GET');
      expect(context.url).toBe('/error');
      expect(context.headers).toBeDefined();
      expect(context.headers['user-agent']).toBe('test-agent');
    });

    it('should sanitize sensitive headers in error logs', async () => {
      await // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      request(app.getHttpServer())
        .get('/error')
        .set('Authorization', 'Bearer secret-token-12345')
        .expect(500);

      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const errorLogCall = (mockLogger.error.mock.calls as any)[0];
      const loggedData = JSON.stringify(errorLogCall);

      // Should not contain actual token
      expect(loggedData).not.toContain('secret-token-12345');
      expect(loggedData).toContain('[REDACTED_TOKEN]');
    });
  });

  describe('Error Stack Traces', () => {
    it('should include stack trace in error logs', async () => {
      await // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      request(app.getHttpServer()).get('/error').expect(500);

      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const errorLogCall = (mockLogger.error.mock.calls as any)[0];
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const context = errorLogCall[1];

      expect(context.stack).toBeDefined();
      expect(typeof context.stack).toBe('string');
      expect(context.stack).toContain('at ');
    });
  });
});
