export class EmailModel {
  to!: string;
  cc?: string;
  bcc?: string;
  replyTo!: string;
  subject!: string;
  text!: string;
  html!: string;
  attachmentPaths?: string;
  messageCategories?: string;
  partyId?: string;
  id: string;
}
