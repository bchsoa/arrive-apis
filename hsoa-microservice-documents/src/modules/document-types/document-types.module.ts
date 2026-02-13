import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DocumentTypesService } from './document-types.service';
import { DocumentTypesController } from './document-types.controller';
import { DocumentTypeEntity } from './entities/document-type.entity';
import { DocumentTypeConverter } from './converters/document-type.converter';

@Module({
  imports: [TypeOrmModule.forFeature([DocumentTypeEntity])],
  controllers: [DocumentTypesController],
  providers: [DocumentTypesService, DocumentTypeConverter],
  exports: [DocumentTypesService],
})
export class DocumentTypesModule {}
