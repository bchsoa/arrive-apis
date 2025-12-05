/**
 * Envelope sender information
 */
export class EnvelopeSender {
  email: string;
  userName: string;
}

/**
 * Envelope signer information
 */
export class EnvelopeSigner {
  recipientId: string;
  email: string;
  name: string;
  status: string;
  signedDateTime?: string;
  deliveredDateTime?: string;
}

/**
 * Envelope recipients structure
 */
export class EnvelopeRecipients {
  signers?: EnvelopeSigner[];
}

/**
 * DocuSign envelope summary structure
 * Contains the core envelope data from DocuSign webhooks
 */
export class EnvelopeSummary {
  envelopeId: string;
  status: string;
  createdDateTime: string;
  sentDateTime: string;
  deliveredDateTime?: string;
  signedDateTime?: string;
  completedDateTime?: string;
  declinedDateTime?: string;
  voidedDateTime?: string;
  voidedReason?: string;
  emailSubject?: string;
  sender?: EnvelopeSender;
  recipients?: EnvelopeRecipients;
}
