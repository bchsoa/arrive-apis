export class CreateBrokerageTransactionRequest {
  buyerUserId: string;
  agentUserId: string;
  buyerFirstName: string;
  buyerMiddleName: string;
  buyerLastName: string;
  commission: number;
  state: string;
  startDate: Date;
  data: string;
}
