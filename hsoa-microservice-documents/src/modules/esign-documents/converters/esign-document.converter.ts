import { Injectable } from '@nestjs/common';
import { EsignDocumentEntity } from '../entities/esign-document.entity';
import { EsignDocument } from '@hsoa/hsoa-api-documents';

@Injectable()
export class EsignDocumentConverter {
  convertToModel(entity: EsignDocumentEntity): EsignDocument {
    const { ...rest } = entity;
    return {
      ...rest,
      documentId: entity.document.id,
    };
  }

  convertManyToModels(entities: EsignDocumentEntity[]): EsignDocument[] {
    return entities.map((e) => this.convertToModel(e));
  }
}
