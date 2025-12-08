import { DocumentSignerEntity } from '../entities/document-signer.entity';
import { DocumentSigner } from '@hsoa/hsoa-api-documents';

export function convertDocumentSignerEntity(
  entity: DocumentSignerEntity,
): DocumentSigner {
  const { ...rest } = entity;
  return {
    ...rest,
    documentId: entity.document.id,
  };
}

export function convertDocumentSignerEntities(
  entities: DocumentSignerEntity[],
): DocumentSigner[] {
  return entities.map((e) => convertDocumentSignerEntity(e));
}
