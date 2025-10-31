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
    const buyer = new Buyer();
    buyer.id = randomUUID();
    buyer.firstName = request.firstName;
    buyer.lastName = request.lastName;
    buyer.email = request.email;
    buyer.addressOne = request.addressOne;
    buyer.addressTwo = request.addressTwo;
    buyer.city = request.city;
    buyer.state = request.state;
    buyer.postalCode = request.postalCode;
    buyer.coBuyers = request.coBuyers.map((b) => this.convertToBuyer(b));
    return buyer;
  }
}
