import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import * as fs from 'fs';

async function generateSwagger() {
  const app = await NestFactory.create(AppModule, { logger: false });

  const config = new DocumentBuilder()
    .setTitle('HSOA Arrive API')
    .setDescription('API documentation for the HSOA Arrive application service')
    .setVersion('1.0')
    .addTag('Agreements', 'Endpoints for managing real estate agreements')
    .addTag('Health', 'Health check endpoints')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  fs.writeFileSync('./swagger.json', JSON.stringify(document, null, 2));

  console.log('Swagger JSON file generated successfully: swagger.json');

  await app.close();
}

generateSwagger().catch((err) => {
  console.error('Error generating Swagger JSON:', err);
  process.exit(1);
});
