import { Injectable } from '@nestjs/common';
import { DocumentStorageEntity } from '../entities/document-storage.entity';
import { DocumentStorage, FileType } from '@hsoa/hsoa-api-documents';

@Injectable()
export class DocumentStorageConverter {
  convertToModel(entity: DocumentStorageEntity): DocumentStorage {
    const { document, ...rest } = entity;
    return {
      ...rest,
      documentId: document.id,
      fileType: entity.fileType as FileType,
    };
  }

  convertManyToModels(entities: DocumentStorageEntity[]): DocumentStorage[] {
    return entities.map((e) => this.convertToModel(e));
  }
}
