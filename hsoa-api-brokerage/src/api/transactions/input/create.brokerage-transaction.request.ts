import { CreatePartyRequest } from '../../parties/input/create.party.request';

export class CreateBrokerageTransactionRequest {
  parties: CreatePartyRequest[];
  agentId: string;
  commission: number;
  state: string;
  startDate: Date;
  endDate: Date;
  data: string;
}
