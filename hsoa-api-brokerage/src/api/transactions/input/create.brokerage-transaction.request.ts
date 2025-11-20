import { CreatePartyRequest } from '../../parties/input/create.party.request';

export class CreateBrokerageTransactionRequest {
  party: CreatePartyRequest;
  agentId: string;
  commission: number;
  state: string;
  startDate: Date;
  endDate: Date;
  data: string;
}
