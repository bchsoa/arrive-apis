import { Module } from '@nestjs/common';
import { DocumentController } from './controllers/document.controller';
import { DocumentsApiModule } from '@hsoa/hsoa-api-documents';
import { DocumentService } from './services/document.service';

@Module({
  controllers: [DocumentController],
  imports: [DocumentsApiModule],
  providers: [DocumentService],
})
export class DocumentsModule {}
