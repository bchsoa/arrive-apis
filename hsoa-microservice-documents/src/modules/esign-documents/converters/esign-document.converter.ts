import { EsignDocumentEntity } from '../entities/esign-document.entity';
import { EsignDocument } from '@hsoa/hsoa-api-documents';

export function convertEsignDocumentEntity(
  entity: EsignDocumentEntity,
): EsignDocument {
  return Object.assign(new EsignDocument(), {
    ...entity,
    documentId: entity.document.id,
  });
}

export function convertEsignDocumentEntities(
  entities: EsignDocumentEntity[],
): EsignDocument[] {
  return entities.map((e) => convertEsignDocumentEntity(e));
}
