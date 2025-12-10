/**
 * Response for document download from DocuSign
 */
export class DownloadDocusignDocumentResponse {
  /**
   * Document content as Buffer
   */
  content: Buffer;

  /**
   * File name
   */
  fileName: string;

  /**
   * File size in bytes
   */
  fileSize: number;

  /**
   * MIME type
   */
  contentType: string;
}
