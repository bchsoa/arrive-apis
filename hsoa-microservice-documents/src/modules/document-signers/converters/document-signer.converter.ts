import { DocumentSignerEntity } from '../entities/document-signer.entity';
import { DocumentSignerModel } from '@hsoa/hsoa-api-documents';
import { SignerRole } from '@hsoa/hsoa-api-documents';

export function convertDocumentSignerEntity(
  input: DocumentSignerEntity,
): DocumentSignerModel {
  const model = new DocumentSignerModel();
  model.id = input.id;
  model.createdBy = input.createdBy;
  model.createdAt = input.createdAt;
  model.updatedAt = input.updatedAt;
  model.documentId = input.documentId.id;
  model.partyId = input.partyId;
  model.signerName = input.signerName;
  model.signerEmail = input.signerEmail;
  model.signerPhone = input.signerPhone;
  model.signerRole = SignerRole[input.signerRole];
  model.signerOrder = input.signerOrder;
  model.isSigned = input.isSigned;
  model.signedAt = input.signedAt;
  return model;
}

export function convertDocumentSignerEntities(
  input: DocumentSignerEntity[],
): DocumentSignerModel[] {
  return input.map((e) => convertDocumentSignerEntity(e));
}
