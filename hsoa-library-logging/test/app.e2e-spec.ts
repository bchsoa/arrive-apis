import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { TestAppModule } from './test-app/test.module';
import type { Logger } from 'winston';

describe('Logging Library Smoke Test (e2e)', () => {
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
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('should apply middleware and generate correlation IDs', async () => {
    const response = await request(app.getHttpServer())
      .get('/health')
      .expect(200);

    expect(response.headers['x-correlation-id']).toBeDefined();
    expect(response.headers['x-correlation-id']).toMatch(/^cid-/);
  });

  it('should log HTTP requests', async () => {
    await request(app.getHttpServer()).get('/health').expect(200);

    expect(mockLogger.info).toHaveBeenCalled();
  });

  it('should handle errors gracefully', async () => {
    await request(app.getHttpServer()).get('/error').expect(500);

    expect(mockLogger.error).toHaveBeenCalled();
  });
});
