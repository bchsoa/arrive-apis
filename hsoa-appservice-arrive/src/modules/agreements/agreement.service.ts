import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CreateAgreementRequest } from './models/input/create-agreement.request';
import { CreateAgreementResponse } from './models/output/create-agreement.response';
import { Transaction } from './models/transaction.model';
import { randomUUID } from 'node:crypto';
import { Buyer } from './models/buyer.model';
import { CreateBuyerRequest } from './models/input/create-buyer.request';
import { GetAgreementsResponse } from './models/output/get-agreements.response';
import { Party } from './models/party.model';
import { DocusignService } from './services/docusign.service';
import { DocusignSessionResponse } from './models/output/docusign-session.response';

@Injectable()
export class AgreementService {
  private readonly logger = new Logger(AgreementService.name);
  private readonly baaTemplateId: string;

  constructor(
    private readonly docusignService: DocusignService,
    private readonly configService: ConfigService,
  ) {
    this.baaTemplateId = this.configService.get<string>('docusign.baaTemplateId')!;
  }
  create(request: CreateAgreementRequest): Promise<CreateAgreementResponse> {
    const agreement = new CreateAgreementResponse();
    const transaction = new Transaction();
    transaction.id = randomUUID();
    agreement.transaction = transaction;

    agreement.buyer = this.convertToBuyer(request.buyer);

    return Promise.resolve(agreement);
  }

  findAll(): GetAgreementsResponse {
    const now = new Date();
    const created = randomUUID();
    const response = new GetAgreementsResponse();
    const transaction = new Transaction();
    transaction.id = randomUUID();
    transaction.address = '111 1st St Wichita, KS 67205';
    transaction.closedDate = new Date();
    transaction.closedReason = 'Property Purchased';
    transaction.status = 'COMPLETED';
    transaction.createdAt = now;
    transaction.updatedAt = now;
    transaction.createdBy = created;
    transaction.updatedBy = created;

    const agent = new Party();
    agent.id = randomUUID();
    agent.firstName = 'Patrick';
    agent.lastName = 'Mahomes';
    agent.email = 'goat@kchiefs.com';
    agent.phone = '(816) 555-1234';
    agent.partyType = 'AGENT';
    agent.isPrimary = false;
    agent.license = '325647854';

    const buyer = new Party();
    buyer.id = randomUUID();
    buyer.firstName = 'Travis';
    buyer.lastName = 'Kelce';
    buyer.email = 'te@kchiefs.com';
    buyer.phone = '(316) 555-9876';
    buyer.partyType = 'BUYER';
    buyer.isPrimary = true;

    transaction.parties = [agent, buyer];

    const transaction2 = new Transaction();
    transaction2.id = randomUUID();
    transaction2.address = '467 7st St Los Angeles, CA 90210';
    transaction2.status = 'PENDING';
    transaction2.createdAt = now;
    transaction2.updatedAt = now;
    transaction2.createdBy = created;
    transaction2.updatedBy = created;

    const agent2 = new Party();
    agent2.id = randomUUID();
    agent2.firstName = 'Jerry';
    agent2.lastName = ' Maguire';
    agent2.email = 'tom@cruise.com';
    agent2.phone = '(567) 555-6473';
    agent2.partyType = 'AGENT';
    agent2.isPrimary = false;
    agent2.license = '325689430';

    const buyer2 = new Party();
    buyer2.id = randomUUID();
    buyer2.firstName = 'Rod';
    buyer2.lastName = 'Tidwell';
    buyer2.email = 'showme@themoney.com';
    buyer2.phone = '(987) 555-1029';
    buyer2.partyType = 'BUYER';
    buyer2.isPrimary = true;

    transaction2.parties = [agent2, buyer2];

    response.transactions = [transaction, transaction2];

    return response;
  }

  findOne(id: number) {
    return `This action returns a #${id} agreement`;
  }

  remove(id: number) {
    return `This action removes a #${id} agreement`;
  }

  async initiateBuyerSigning(
    agreementId: string,
    buyerEmail: string,
    buyerName: string,
    returnUrl: string,
  ): Promise<DocusignSessionResponse> {
    this.logger.log(
      `Initiating buyer signing for agreement ${agreementId} by ${buyerEmail}`,
    );

    return this.docusignService.createEmbeddedSigningSession({
      templateId: this.baaTemplateId,
      roleName: 'Buyer 1',
      signerEmail: buyerEmail,
      signerName: buyerName,
      signerClientUserId: `buyer-${agreementId}`,
      returnUrl,
    });
  }

  async initiateAgentSigning(
    agreementId: string,
    agentEmail: string,
    agentName: string,
    returnUrl: string,
  ): Promise<DocusignSessionResponse> {
    this.logger.log(
      `Initiating agent signing for agreement ${agreementId} by ${agentEmail}`,
    );

    return this.docusignService.createEmbeddedSigningSession({
      templateId: this.baaTemplateId,
      roleName: 'Agent',
      signerEmail: agentEmail,
      signerName: agentName,
      signerClientUserId: `agent-${agreementId}`,
      returnUrl,
    });
  }

  private convertToBuyer(request: CreateBuyerRequest): Buyer {
    const { coBuyers: requestCoBuyers, ...rest } = request;

    const coBuyers: Buyer[] = requestCoBuyers.map((b) =>
      this.convertToBuyer(b),
    );

    return {
      id: randomUUID(),
      coBuyers,
      ...rest,
    };
  }
}
