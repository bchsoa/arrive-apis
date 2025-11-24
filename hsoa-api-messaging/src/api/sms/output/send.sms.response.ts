import { TwilioStatus } from '../twilio-status.enums';

export class SendSmsResponse {
  status: number;
  smsStatus: TwilioStatus | undefined;
  message: string;
  code: string;
  moreInfo: string;
}
