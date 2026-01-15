import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import helmet from 'helmet';

describe('Security Headers (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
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
  });

  describe('headers that SHOULD be present', () => {
    it('should include X-Content-Type-Options: nosniff', async () => {
      const response = await request(app.getHttpServer()).get('/health');
      expect(response.headers['x-content-type-options']).toBe('nosniff');
    });

    it('should include X-Frame-Options', async () => {
      const response = await request(app.getHttpServer()).get('/health');
      expect(response.headers['x-frame-options']).toBe('SAMEORIGIN');
    });

    it('should include Strict-Transport-Security', async () => {
      const response = await request(app.getHttpServer()).get('/health');
      expect(response.headers['strict-transport-security']).toBeDefined();
    });

    it('should include X-DNS-Prefetch-Control', async () => {
      const response = await request(app.getHttpServer()).get('/health');
      expect(response.headers['x-dns-prefetch-control']).toBe('off');
    });

    it('should NOT include X-Powered-By', async () => {
      const response = await request(app.getHttpServer()).get('/health');
      expect(response.headers['x-powered-by']).toBeUndefined();
    });
  });

  describe('headers that SHOULD NOT be present (disabled for API compatibility)', () => {
    it('should NOT include Content-Security-Policy', async () => {
      const response = await request(app.getHttpServer()).get('/health');
      expect(response.headers['content-security-policy']).toBeUndefined();
    });

    it('should NOT include Cross-Origin-Embedder-Policy', async () => {
      const response = await request(app.getHttpServer()).get('/health');
      expect(response.headers['cross-origin-embedder-policy']).toBeUndefined();
    });

    it('should NOT include Cross-Origin-Opener-Policy', async () => {
      const response = await request(app.getHttpServer()).get('/health');
      expect(response.headers['cross-origin-opener-policy']).toBeUndefined();
    });

    it('should NOT include Cross-Origin-Resource-Policy', async () => {
      const response = await request(app.getHttpServer()).get('/health');
      expect(response.headers['cross-origin-resource-policy']).toBeUndefined();
    });
  });
});
