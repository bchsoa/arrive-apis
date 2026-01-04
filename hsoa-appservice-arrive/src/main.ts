import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ConfigService } from '@hsoa/hsoa-library-config';
import { LoggerService } from '@hsoa/hsoa-library-logging';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    rawBody: true, // Enable raw body for signature validation
  });
  const configService = app.get(ConfigService);

  app.enableCors({
    origin: '*',
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    // credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
    }),
  );

  // Swagger configuration
  const config = new DocumentBuilder()
    .setTitle('HSOA Arrive API')
    .setDescription('API documentation for the HSOA Arrive application service')
    .setVersion('1.0')
    .addTag('Agreements', 'Endpoints for managing real estate agreements')
    .addTag('Health', 'Health check endpoints')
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

  const port = configService.getServicePort('arrive');
  await app.listen(port);

  const logger = app.get(LoggerService);
  logger.log(
    `Application is running on: http://localhost:${port}`,
    'Bootstrap',
  );
  logger.log(
    `Swagger UI is available at: http://localhost:${port}/api-docs`,
    'Bootstrap',
  );
}
bootstrap().catch((err) => {
  console.error(err);
});
