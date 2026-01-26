import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ConfigService } from '@hsoa/hsoa-library-config';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import { VersionService } from '@hsoa/hsoa-library-health';
import { GlobalExceptionFilter } from '@hsoa/hsoa-library-commons';
import helmet from 'helmet';
import { extractOrigin } from './utils/extract-origin';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    rawBody: true, // Enable raw body for signature validation
  });
  const configService = app.get(ConfigService);
  const logger = app.get(LoggerService);

  // Register global exception filter for standardized error responses
  app.useGlobalFilters(
    new GlobalExceptionFilter({
      serviceName: 'hsoa-appservice-arrive',
      logger,
    }),
  );

  // Security headers - safe configuration for API
  app.use(
    helmet({
      // Disable headers that can break things for APIs
      contentSecurityPolicy: false, // Not needed for JSON API, breaks Swagger
      crossOriginEmbedderPolicy: false, // Can interfere with cross-origin requests
      crossOriginOpenerPolicy: false, // Not relevant for API
      crossOriginResourcePolicy: false, // Can interfere with cross-origin requests
      // These remain enabled by default (safe for API):
      // - X-Content-Type-Options: nosniff
      // - X-Frame-Options: SAMEORIGIN
      // - Strict-Transport-Security (HSTS)
      // - X-DNS-Prefetch-Control: off
      // - Removes X-Powered-By header
    }),
  );

  // Build allowed origins from existing app URL configuration
  const allowedOrigins = [
    configService.getAppUrl('agent'),
    configService.getAppUrl('buyer'),
  ]
    .filter(Boolean)
    .map(extractOrigin);

  logger.info(
    `CORS allowed origins: ${allowedOrigins.join(', ')}`,
    'Bootstrap',
  );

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

  // Swagger configuration - only in non-production environments
  if (process.env.NODE_ENV !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('HSOA Arrive API')
      .setDescription(
        'API documentation for the HSOA Arrive application service',
      )
      .setVersion('1.0')
      .addTag('Agreements', 'Endpoints for managing real estate agreements')
      .addTag('Health', 'Health check endpoints')
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api-docs', app, document, {
      swaggerOptions: {
        persistAuthorization: true,
        docExpansion: 'none',
        filter: true,
        showRequestDuration: true,
      },
    });

    logger.info(
      `Swagger UI available at: http://localhost:${configService.getServicePort('arrive')}/api-docs`,
      'Bootstrap',
    );
  }

  const port = configService.getServicePort('arrive');
  await app.listen(port);

  const versionService = app.get(VersionService);
  const versionInfo = versionService.getVersionInfo();
  logger.info(
    `Application is running on: http://localhost:${port}`,
    'Bootstrap',
  );
  logger.info(
    `Swagger UI is available at: http://localhost:${port}/api-docs`,
    'Bootstrap',
  );
  logger.info(
    `Version: ${versionInfo.version}, Commit: ${versionInfo.commit}, Build Time: ${versionInfo.buildTime}`,
    'Bootstrap',
  );
}
bootstrap().catch((err) => {
  console.error(err);
});
