import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { TestAppModule } from '../test-app/test.module';
import { LoggerService } from '../../src/services/logger.service';
import { ExceptionLoggingFilter } from '../../src/filters/exception-logging.filter';
import type { Logger } from 'winston';

describe('PII Sanitization Integration (e2e)', () => {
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

  describe('Request Body Sanitization', () => {
    it('should redact SSN in request body logs', async () => {
      await // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      request(app.getHttpServer())
        .post('/sensitive-data')
        .send({
          name: 'John Doe',
          ssn: '123-45-6789',
          socialSecurityNumber: '987-65-4321',
        })
        .expect(201);

      const allLogs = JSON.stringify(mockLogger.info.mock.calls);

      // Should not contain actual SSN
      expect(allLogs).not.toContain('123-45-6789');
      expect(allLogs).not.toContain('987-65-4321');

      // Should contain redacted markers
      expect(allLogs).toContain('[REDACTED_SSN]');
    });

    it('should redact email addresses in request body logs', async () => {
      await // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      request(app.getHttpServer())
        .post('/sensitive-data')
        .send({
          userEmail: 'sensitive@example.com',
          email: 'another@test.com',
        })
        .expect(201);

      const allLogs = JSON.stringify(mockLogger.info.mock.calls);

      expect(allLogs).not.toContain('sensitive@example.com');
      expect(allLogs).not.toContain('another@test.com');
      expect(allLogs).toContain('[REDACTED_EMAIL]');
    });

    it('should redact credit card numbers in request body logs', async () => {
      await // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      request(app.getHttpServer())
        .post('/sensitive-data')
        .send({
          creditCard: '4532-1111-2222-3333',
          cardNumber: '5500000000000004',
        })
        .expect(201);

      const allLogs = JSON.stringify(mockLogger.info.mock.calls);

      expect(allLogs).not.toContain('4532-1111-2222-3333');
      expect(allLogs).not.toContain('5500000000000004');
      expect(allLogs).toContain('[REDACTED_CARD]');
    });

    it('should redact phone numbers in request body logs', async () => {
      await // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      request(app.getHttpServer())
        .post('/sensitive-data')
        .send({
          phone: '555-123-4567',
          phoneNumber: '(555) 987-6543',
        })
        .expect(201);

      const allLogs = JSON.stringify(mockLogger.info.mock.calls);

      expect(allLogs).not.toContain('555-123-4567');
      expect(allLogs).not.toContain('(555) 987-6543');
      expect(allLogs).toContain('[REDACTED_PHONE]');
    });

    it('should redact authorization tokens in headers', async () => {
      await // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      request(app.getHttpServer())
        .post('/sensitive-data')
        .set('Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9')
        .send({ data: 'test' })
        .expect(201);

      const allLogs = JSON.stringify(mockLogger.info.mock.calls);

      expect(allLogs).not.toContain('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9');
      expect(allLogs).toContain('[REDACTED_TOKEN]');
    });
  });

  describe('Response Body Sanitization', () => {
    it('should redact SSN in response body logged by service', async () => {
      await // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      request(app.getHttpServer()).get('/users/123').expect(200);

      const allLogs = JSON.stringify(mockLogger.info.mock.calls);

      // Service logs user data which should be sanitized
      expect(allLogs).not.toContain('123-45-6789');
    });
  });

  describe('Nested Object Sanitization', () => {
    it('should sanitize deeply nested sensitive data', async () => {
      await // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      request(app.getHttpServer())
        .post('/sensitive-data')
        .send({
          user: {
            personalInfo: {
              ssn: '123-45-6789',
              contact: {
                email: 'nested@example.com',
              },
            },
          },
        })
        .expect(201);

      const allLogs = JSON.stringify(mockLogger.info.mock.calls);

      expect(allLogs).not.toContain('123-45-6789');
      expect(allLogs).not.toContain('nested@example.com');
      expect(allLogs).toContain('[REDACTED');
    });

    it('should sanitize arrays containing sensitive data', async () => {
      await // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      request(app.getHttpServer())
        .post('/sensitive-data')
        .send({
          users: [
            { email: 'user1@example.com', ssn: '111-11-1111' },
            { email: 'user2@example.com', ssn: '222-22-2222' },
          ],
        })
        .expect(201);

      const allLogs = JSON.stringify(mockLogger.info.mock.calls);

      expect(allLogs).not.toContain('user1@example.com');
      expect(allLogs).not.toContain('user2@example.com');
      expect(allLogs).not.toContain('111-11-1111');
      expect(allLogs).not.toContain('222-22-2222');
    });
  });

  describe('Password Sanitization', () => {
    it('should redact password fields', async () => {
      await // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      request(app.getHttpServer())
        .post('/sensitive-data')
        .send({
          username: 'john',
          password: 'super-secret-password-123',
          confirmPassword: 'super-secret-password-123',
        })
        .expect(201);

      const allLogs = JSON.stringify(mockLogger.info.mock.calls);

      expect(allLogs).not.toContain('super-secret-password-123');
      expect(allLogs).toContain('[REDACTED_PASSWORD]');
    });

    it('should redact API keys and secrets', async () => {
      await // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      request(app.getHttpServer())
        .post('/sensitive-data')
        .send({
          apiKey: 'sk_live_abc123def456',
          apiSecret: 'secret_xyz789',
          accessToken: 'token_abc123',
        })
        .expect(201);

      const allLogs = JSON.stringify(mockLogger.info.mock.calls);

      expect(allLogs).not.toContain('sk_live_abc123def456');
      expect(allLogs).not.toContain('secret_xyz789');
      expect(allLogs).not.toContain('token_abc123');
    });
  });

  describe('Mixed Sensitive and Non-Sensitive Data', () => {
    it('should preserve non-sensitive data while redacting sensitive data', async () => {
      await // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      request(app.getHttpServer())
        .post('/sensitive-data')
        .send({
          name: 'John Doe',
          age: 30,
          ssn: '123-45-6789',
          city: 'New York',
          email: 'john@example.com',
          country: 'USA',
        })
        .expect(201);

      const allLogs = JSON.stringify(mockLogger.info.mock.calls);

      // Should preserve non-sensitive data
      expect(allLogs).toContain('John Doe');
      expect(allLogs).toContain('30');
      expect(allLogs).toContain('New York');
      expect(allLogs).toContain('USA');

      // Should redact sensitive data
      expect(allLogs).not.toContain('123-45-6789');
      expect(allLogs).not.toContain('john@example.com');
      expect(allLogs).toContain('[REDACTED');
    });
  });

  describe('Query Parameters', () => {
    it('should sanitize sensitive data in query parameters', async () => {
      await // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      request(app.getHttpServer())
        .get('/health?ssn=123-45-6789&email=test@example.com')
        .expect(200);

      const allLogs = JSON.stringify(mockLogger.info.mock.calls);

      expect(allLogs).not.toContain('123-45-6789');
    });
  });
});
