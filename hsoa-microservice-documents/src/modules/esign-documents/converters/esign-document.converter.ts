import { EsignDocumentEntity } from '../entities/esign-document.entity';
import { EsignDocument } from '@hsoa/hsoa-api-documents';
import { ProviderCode } from '@hsoa/hsoa-api-documents';

export function convertEsignDocumentEntity(
  input: EsignDocumentEntity,
): EsignDocument {
  const model = new EsignDocument();
  model.id = input.id;
  model.createdBy = input.createdBy;
  model.createdAt = input.createdAt;
  model.updatedAt = input.updatedAt;
  model.documentId = input.documentId;
  model.eSignProviderCode = ProviderCode[input.eSignProviderCode];
  model.providerEnvelopeId = input.providerEnvelopeId;
  model.status = input.status;
  model.requestJson = input.requestJson;
  model.responseJson = input.responseJson;
  return model;
}

export function convertEsignDocumentEntities(
  input: EsignDocumentEntity[],
): EsignDocument[] {
  return input.map((e) => convertEsignDocumentEntity(e));
}
