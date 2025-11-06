import { Injectable } from '@nestjs/common';
import { CreateAgreementRequest } from './models/input/create-agreement.request';
import { CreateAgreementResponse } from './models/output/create-agreement.response';
import { Transaction } from './models/transaction.model';
import { randomUUID } from 'node:crypto';
import { Buyer } from './models/buyer.model';
import { CreateBuyerRequest } from './models/input/create-buyer.request';
import { GetAgreementsResponse } from './models/output/get-agreements.response';
import { Party } from './models/party.model';

@Injectable()
export class AgreementService {
  create(request: CreateAgreementRequest): Promise<CreateAgreementResponse> {
    const agreement = new CreateAgreementResponse();
    const transaction = new Transaction();
    transaction.id = randomUUID();
    agreement.transaction = transaction;

    agreement.buyer = this.convertToBuyer(request.buyer);

    return Promise.resolve(agreement);
  }

  findAll(): GetAgreementsResponse {
    // mocking data
    const now = new Date();
    const created = randomUUID();
    const response = new GetAgreementsResponse();
    const transaction = new Transaction();
    transaction.id = randomUUID();
    transaction.address = '111 1st St Wichita, KS 67205';
    transaction.closedDate = new Date();
    transaction.closedReason = 'Property Purchased';
    transaction.createdAt = now;
    transaction.updatedAt = now;
    transaction.createdBy = created;
    transaction.updatedBy = created;

    const agent = new Party();
    agent.id = randomUUID();
    agent.firstName = 'Patrick';
    agent.lastName = 'Mahomes';
    agent.email = 'goat@kchiefs.com';
    agent.partyType = 'AGENT';
    agent.isPrimary = false;

    const buyer = new Party();
    buyer.id = randomUUID();
    buyer.firstName = 'Travis';
    buyer.lastName = 'Kecle';
    buyer.email = 'te@kchiefs.com';
    buyer.partyType = 'BUYER';
    buyer.isPrimary = true;

    transaction.parties = [agent, buyer];

    response.transactions = [transaction];

    return response;
  }

  findOne(id: number) {
    return `This action returns a #${id} agreement`;
  }

  remove(id: number) {
    return `This action removes a #${id} agreement`;
  }

  private convertToBuyer(request: CreateBuyerRequest): Buyer {
    const { coBuyers: requestCoBuyers, ...rest } = request;

    const coBuyers: Buyer[] = requestCoBuyers.map((b) =>
      this.convertToBuyer(b),
    );

    return {
      id: randomUUID(),
      coBuyers,
      ...rest, // all other fields
    };
  }
}
