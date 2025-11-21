export class SendGridAttachment {
  filename: string;
  type: string;
  content: string;
  disposition: string;

  constructor(
    filename: string,
    type: string,
    content: string,
    disposition: string,
  ) {
    this.filename = filename;
    this.type = type;
    this.content = content;
    this.disposition = disposition;
  }
}
