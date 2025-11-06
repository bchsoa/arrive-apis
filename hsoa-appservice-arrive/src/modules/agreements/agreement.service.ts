import { Injectable } from '@nestjs/common';
import { CreateAgreementRequest } from './models/input/create-agreement.request';
import { CreateAgreementResponse } from './models/output/create-agreement.response';
import { Transaction } from './models/transaction.model';
import { randomUUID } from 'node:crypto';
import { Buyer } from './models/buyer.model';
import { CreateBuyerRequest } from './models/input/create-buyer.request';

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

  findAll() {
    return `This action returns all agreements`;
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
