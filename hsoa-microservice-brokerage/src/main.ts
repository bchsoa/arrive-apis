import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@hsoa/hsoa-library-config';
import { GlobalExceptionFilter } from '@hsoa/hsoa-library-commons';
import { LoggerService } from '@hsoa/hsoa-library-logging';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);
  const logger = app.get(LoggerService);

  // Register global exception filter for standardized error responses
  app.useGlobalFilters(
    new GlobalExceptionFilter({
      serviceName: 'hsoa-microservice-brokerage',
      logger,
    }),
  );

  app.useGlobalPipes(new ValidationPipe());
  await app.listen(configService.getServicePort('brokerage'));
}
void bootstrap();
