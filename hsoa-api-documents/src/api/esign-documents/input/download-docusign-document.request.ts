import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

/**
 * Request for downloading a document from DocuSign
 */
export class DownloadDocusignDocumentRequest {
  @IsNotEmpty()
  @IsString()
  envelopeId: string;

  @IsOptional()
  @IsString()
  documentId?: string = 'combined';
}
