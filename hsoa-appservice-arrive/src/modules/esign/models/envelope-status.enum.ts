/**
 * DocuSign envelope status values
 * @see https://developers.docusign.com/docs/esign-rest-api/esign101/concepts/envelopes/status-codes/#enve
 */
export enum EnvelopeStatus {
  /** The envelope has been completed by all recipients */
  COMPLETED = 'completed',

  /** The envelope has been opened by the sender for correction. The signing process is stopped */
  CORRECT = 'correct',

  /** The envelope is in a draft state and has not been sent for signing */
  CREATED = 'created',

  /** The envelope has been declined for signing by one of the recipients */
  DECLINED = 'declined',

  /** All recipients have viewed the document(s) through the DocuSign website */
  DELIVERED = 'delivered',

  /** An email notification with a link to the envelope has been sent to at least one recipient */
  SENT = 'sent',

  /** The envelope has been signed by all the recipients (temporary state before completed) */
  SIGNED = 'signed',

  /** The envelope is a template*/
  TEMPLATE = 'template',

  /** The envelope has been voided by the sender or has expired */
  VOIDED = 'voided',
}
