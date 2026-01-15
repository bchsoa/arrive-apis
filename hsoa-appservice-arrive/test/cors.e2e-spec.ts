import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { extractOrigin } from '../src/utils/extract-origin';
import helmet from 'helmet';

describe('CORS (e2e)', () => {
  let app: INestApplication<App>;

  // Test origins
  const ALLOWED_AGENT_ORIGIN = 'https://agent.test.arrivehome.net';
  const ALLOWED_BUYER_ORIGIN = 'https://app.test.arrivehome.net';
  const DISALLOWED_ORIGIN = 'https://evil.com';

  beforeAll(async () => {
    // Set environment variables for test
    process.env.AGENT_APP_URL = ALLOWED_AGENT_ORIGIN;
    process.env.BUYER_APP_URL = ALLOWED_BUYER_ORIGIN;

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    // Apply the same middleware as main.ts
    app.use(
      helmet({
        contentSecurityPolicy: false,
        crossOriginEmbedderPolicy: false,
        crossOriginOpenerPolicy: false,
        crossOriginResourcePolicy: false,
      }),
    );

    // Build allowed origins
    const allowedOrigins = [ALLOWED_AGENT_ORIGIN, ALLOWED_BUYER_ORIGIN]
      .filter(Boolean)
      .map(extractOrigin);

    app.enableCors({
      origin: (origin, callback) => {
        // Allow requests with no origin (mobile apps, Postman, curl)
        if (!origin) {
          callback(null, true);
          return;
        }

        if (allowedOrigins.includes(origin)) {
          callback(null, true);
        } else {
          callback(new Error(`Origin ${origin} not allowed by CORS`));
        }
      },
      methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    });

    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
      }),
    );

    await app.init();
  });

  afterAll(async () => {
    await app.close();
    // Clean up env vars
    delete process.env.AGENT_APP_URL;
    delete process.env.BUYER_APP_URL;
  });

  it('should allow requests from agent app origin', async () => {
    const response = await request(app.getHttpServer())
      .get('/health')
      .set('Origin', ALLOWED_AGENT_ORIGIN);

    expect(response.headers['access-control-allow-origin']).toBe(
      ALLOWED_AGENT_ORIGIN,
    );
  });

  it('should allow requests from buyer app origin', async () => {
    const response = await request(app.getHttpServer())
      .get('/health')
      .set('Origin', ALLOWED_BUYER_ORIGIN);

    expect(response.headers['access-control-allow-origin']).toBe(
      ALLOWED_BUYER_ORIGIN,
    );
  });

  it('should reject requests from disallowed origins', async () => {
    const response = await request(app.getHttpServer())
      .get('/health')
      .set('Origin', DISALLOWED_ORIGIN);

    // When origin is rejected, no CORS headers should be present
    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('should allow requests with no origin header', async () => {
    const response = await request(app.getHttpServer()).get('/health');

    // Request should succeed (status 200)
    expect(response.status).toBe(200);
  });

  it('should handle preflight OPTIONS requests for allowed origins', async () => {
    const response = await request(app.getHttpServer())
      .options('/health')
      .set('Origin', ALLOWED_AGENT_ORIGIN)
      .set('Access-Control-Request-Method', 'POST');

    expect(response.headers['access-control-allow-origin']).toBe(
      ALLOWED_AGENT_ORIGIN,
    );
    expect(response.headers['access-control-allow-methods']).toContain('POST');
  });
});
