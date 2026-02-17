import { Injectable } from '@nestjs/common';
import { DocumentTypeEntity } from '../entities/document-type.entity';
import { DocumentType } from '@hsoa/hsoa-api-documents';

@Injectable()
export class DocumentTypeConverter {
  convertToModel(entity: DocumentTypeEntity): DocumentType {
    const { ...rest } = entity;
    return {
      ...rest,
    };
  }

  convertManyToModels(entities: DocumentTypeEntity[]): DocumentType[] {
    return entities.map((e) => this.convertToModel(e));
  }
}
