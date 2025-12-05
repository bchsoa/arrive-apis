import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CreateAgreementRequest } from './models/input/create-agreement.request';
import { CreateDraftPreviewRequest } from './models/input/create-draft-preview.request';
import { CreateAgreementResponse } from './models/output/create.agreement.response';
import { GetAgreementsResponse } from './models/output/get.agreements.response';
import { GetAgreementResponse } from './models/output/get.agreement.response';
import {
  unhash,
  extractBuyerAndTransaction,
  withMicroserviceErrorHandling,
  hash,
} from '@hsoa/hsoa-library-commons';
import {
  BrokerageTransactionClient,
  PartyClient,
  GetBrokerageTransactionResponse,
  GetBrokerageTransactionsResponse,
  GetPartiesResponse,
  PartyType,
  Party as BrokerageParty,
  BrokerageTransaction,
  CreateBrokerageTransactionRequest,
  CreatePartyRequest,
} from '@hsoa/hsoa-api-brokerage';
import {
  EmailClient,
  SendEmailTemplateRequest,
  EmailRecipientModel,
  SendEmailResponse,
  EmailTemplate,
} from '@hsoa/hsoa-api-messaging';
import { GetUserResponse, User, UserClient } from '@hsoa/hsoa-api-auth';
import { convertToAgreementResponse } from './converters/agreement-response.converter';
import { DocusignService } from '../esign/services/docusign.service';
import { DocusignSessionResponse } from './models/output/docusign-session.response';
import { DocusignEnvelopePreviewResponse } from './models/output/docusign-envelope-preview.response';
import { AuthContextService } from '@hsoa/hsoa-library-auth';
import {
  BusinessType,
  DocumentClient,
  DocumentSignerClient,
  DocumentTemplateClient,
  DocumentTypeClient,
  EsignDocumentClient,
} from '@hsoa/hsoa-api-documents';

@Injectable()
export class AgreementService {
  private readonly logger = new Logger(AgreementService.name);
  private readonly baaTemplateId: string;

  constructor(
    private readonly partyClient: PartyClient,
    private readonly transactionClient: BrokerageTransactionClient,
    private readonly userClient: UserClient,
    private readonly docusignService: DocusignService,
    private readonly configService: ConfigService,
    private readonly emailClient: EmailClient,
    private readonly authContextService: AuthContextService,
    private readonly documentClient: DocumentClient,
    private readonly documentTypeClient: DocumentTypeClient,
    private readonly documentTemplateClient: DocumentTemplateClient,
    private readonly esignDocumentClient: EsignDocumentClient,
    private readonly DocumentSignerClient: DocumentSignerClient,
  ) {
    this.baaTemplateId = this.configService.get<string>(
      'docusign.baaTemplateId',
    )!;
  }

  async create(
    request: CreateAgreementRequest,
  ): Promise<CreateAgreementResponse> {
    const user: User | undefined = this.authContextService.getUser();

    if (!user) {
      throw new BadRequestException(
        'Current user not found in authentication context',
      );
    }

    // Create the primary buyer party request
    const buyerRequest = new CreatePartyRequest();
    buyerRequest.firstName = request.buyer.firstName;
    buyerRequest.lastName = request.buyer.lastName;
    buyerRequest.email = request.buyer.email;
    buyerRequest.phone = request.buyer.phone;
    buyerRequest.address = request.buyer.address;
    buyerRequest.partyType = PartyType.BUYER;

    // Create party requests for all co-buyers
    const coBuyerRequests: CreatePartyRequest[] = (
      request.buyer.coBuyers || []
    ).map((coBuyer) => {
      const coBuyerRequest = new CreatePartyRequest();
      coBuyerRequest.firstName = coBuyer.firstName;
      coBuyerRequest.lastName = coBuyer.lastName;
      coBuyerRequest.email = coBuyer.email;
      coBuyerRequest.phone = coBuyer.phone;
      coBuyerRequest.address = coBuyer.address;
      coBuyerRequest.partyType = PartyType.COBUYER;
      return coBuyerRequest;
    });

    const createTransactionRequest: CreateBrokerageTransactionRequest =
      new CreateBrokerageTransactionRequest();

    // this is the user ID to fetch the agent in the transaction service
    createTransactionRequest.agentId = user.id;

    // Combine buyer and co-buyers into parties array
    createTransactionRequest.parties = [buyerRequest, ...coBuyerRequests];

    createTransactionRequest.commission = request.commission;
    createTransactionRequest.startDate = request.startDate;
    createTransactionRequest.endDate = request.endDate;
    createTransactionRequest.state = request.state;

    const response = await this.transactionClient.create(
      createTransactionRequest,
    );

    if (!response || !response.id) {
      throw new BadRequestException('Could not create Agreement');
    }

    // Fetch the created transaction with all its relationships
    const transactionResponse =
      await withMicroserviceErrorHandling<GetBrokerageTransactionResponse>(
        () => this.transactionClient.findOne(response.id),
        `Transaction with ID ${response.id} not found`,
      );

    // Build the full agreement data
    const getAgreementResponse = await this.buildAgreementFromTransaction(
      transactionResponse.transaction,
    );

    // Convert to CreateAgreementResponse
    const createAgreementResponse = new CreateAgreementResponse();

    createAgreementResponse.id = hash(
      `buyerId:${getAgreementResponse.buyer.id}+transactionId:${transactionResponse.transaction.id}`,
    );

    await this.sendLink(createAgreementResponse.id);

    return createAgreementResponse;
  }

  async findAll(): Promise<GetAgreementsResponse> {
    // Get all transactions
    const transactionsResponse =
      await withMicroserviceErrorHandling<GetBrokerageTransactionsResponse>(
        () => this.transactionClient.findAll(),
        'Failed to retrieve transactions',
      );

    // Build agreements for each transaction
    const agreements: GetAgreementResponse[] = [];
    for (const transaction of transactionsResponse.transactions) {
      try {
        const agreement = await this.buildAgreementFromTransaction(transaction);
        agreements.push(agreement);
      } catch (error) {
        // Log error but continue processing other transactions
        console.error(
          `Failed to build agreement for transaction ${transaction.id}:`,
          error,
        );
      }
    }

    const response = new GetAgreementsResponse();
    response.agreements = agreements;

    return response;
  }

  async findOne(id: string): Promise<GetAgreementResponse> {
    // Decode the hash to get buyer and transaction IDs
    let buyerId: string;
    let transactionId: string;

    try {
      const decoded = unhash(id);
      [buyerId, transactionId] = extractBuyerAndTransaction(decoded);
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (error) {
      throw new BadRequestException('Invalid or malformed agreement ID');
    }

    const brokerageTransactionResponse =
      await withMicroserviceErrorHandling<GetBrokerageTransactionResponse>(
        () => this.transactionClient.findOne(transactionId),
        `Transaction with ID ${transactionId} not found`,
      );

    const partiesResponse =
      await withMicroserviceErrorHandling<GetPartiesResponse>(
        () => this.partyClient.findByTransactionId(transactionId),
        `Parties with ID ${transactionId} not found`,
      );

    const buyerParty: BrokerageParty | undefined = partiesResponse.parties.find(
      (p) => p.partyType === PartyType.BUYER,
    );

    const agentParty: BrokerageParty | undefined = partiesResponse.parties.find(
      (p) => p.partyType === PartyType.BUYER_AGENT,
    );

    if (!buyerParty) {
      throw new BadRequestException(
        `Buyer party not found for transaction ${transactionId}`,
      );
    }

    if (buyerParty.userId !== buyerId) {
      throw new BadRequestException(
        `Buyer ID mismatch: expected ${buyerId}, but found ${buyerParty.userId} for transaction ${transactionId}`,
      );
    }

    if (!agentParty) {
      throw new BadRequestException(
        `Buyer agent not found for transaction ${transactionId}`,
      );
    }

    const buyerUser = await withMicroserviceErrorHandling<GetUserResponse>(
      () => this.userClient.findOne(buyerParty.userId!),
      `User with ID ${buyerParty.userId} not found`,
    );

    const agentUser = await withMicroserviceErrorHandling<GetUserResponse>(
      () => this.userClient.findOne(agentParty.userId!),
      `User with ID ${agentParty.userId} not found`,
    );

    return convertToAgreementResponse(
      brokerageTransactionResponse.transaction,
      buyerUser.user,
      buyerId,
      agentUser.user,
      agentParty.id,
    );
  }

  remove(id: number) {
    return `This action removes a #${id} agreement`;
  }

  async sendLink(hashedId: string): Promise<void> {
    console.log(hashedId);
    const expandedId = extractBuyerAndTransaction(unhash(hashedId));

    const transaction = await this.transactionClient.findOne(expandedId[1]);
    const agreement = await this.buildAgreementFromTransaction(
      transaction.transaction,
    );

    const recipient = new EmailRecipientModel();
    recipient.firstName = agreement.buyer.firstName;
    recipient.lastName = agreement.buyer.lastName;
    recipient.emailAddress = agreement.buyer.email;
    recipient.partyId = agreement.buyer.id;

    const sender = new EmailRecipientModel();
    sender.firstName = agreement.agent.firstName;
    sender.lastName = agreement.agent.lastName;
    sender.emailAddress = agreement.agent.email;

    const sendEmailRequest = new SendEmailTemplateRequest();
    sendEmailRequest.recipient = recipient;
    sendEmailRequest.sender = sender;
    sendEmailRequest.template = EmailTemplate.BUYER_ARRIVE_APP_LINK;
    sendEmailRequest.data = {
      url: `http://localhost:59335/#/${hashedId}`,
    };

    const res: SendEmailResponse =
      await this.emailClient.sendEmailTemplate(sendEmailRequest);
    console.log(res);
  }

  private async buildAgreementFromTransaction(
    transaction: BrokerageTransaction,
  ): Promise<GetAgreementResponse> {
    // Get parties for this transaction
    const partiesResponse =
      await withMicroserviceErrorHandling<GetPartiesResponse>(
        () => this.partyClient.findByTransactionId(transaction.id),
        `Parties for transaction ${transaction.id} not found`,
      );

    // Find buyer and agent parties
    const buyerParty: BrokerageParty | undefined = partiesResponse.parties.find(
      (p) => p.partyType === PartyType.BUYER,
    );

    const agentParty: BrokerageParty | undefined = partiesResponse.parties.find(
      (p) => p.partyType === PartyType.BUYER_AGENT,
    );

    if (!buyerParty) {
      throw new BadRequestException(
        `Buyer party not found for transaction ${transaction.id}`,
      );
    }

    if (!agentParty) {
      throw new BadRequestException(
        `Buyer agent not found for transaction ${transaction.id}`,
      );
    }

    // Get user details for buyer and agent
    const buyerUser = await withMicroserviceErrorHandling<GetUserResponse>(
      () => this.userClient.findOne(buyerParty.userId!),
      `User with ID ${buyerParty.userId} not found`,
    );

    const agentUser = await withMicroserviceErrorHandling<GetUserResponse>(
      () => this.userClient.findOne(agentParty.userId!),
      `User with ID ${agentParty.userId} not found`,
    );

    // Convert to agreement response
    return convertToAgreementResponse(
      transaction,
      buyerUser.user,
      buyerParty.userId!,
      agentUser.user,
      agentParty.id,
    );
  }

  async initiateBuyerSigning(
    agreementId: string,
    buyerEmail: string,
    firstName: string,
    lastName: string,
    returnUrl: string,
  ): Promise<DocusignSessionResponse> {
    this.logger.log(
      `Initiating buyer signing for agreement ${agreementId} by ${buyerEmail}`,
    );

    return this.docusignService.createEmbeddedSigningSession({
      templateId: this.baaTemplateId,
      roleName: 'Buyer 1',
      signerEmail: buyerEmail,
      signerName: `${firstName} ${lastName}`,
      signerClientUserId: `buyer-${agreementId}`,
      returnUrl,
      firstName,
      lastName,
    });
  }

  async initiateAgentSigning(
    agreementId: string,
    agentEmail: string,
    agentName: string,
    returnUrl: string,
    documentTypeCode: string,
  ): Promise<DocusignSessionResponse> {
    this.logger.log(
      `Initiating agent signing for agreement ${agreementId} by ${agentEmail}`,
    );

    const user: User | undefined = this.authContextService.getUser();
    if (!user) {
      throw new BadRequestException(
        'Current user not found in authentication context',
      );
    }

    // Get the document type - will throw NotFoundException if not found or not esign enabled
    const documentType =
      await this.documentTypeClient.findByDocumentTypeCode(documentTypeCode);

    // Get the template - will throw NotFoundException if not found
    const documentTemplate =
      await this.documentTemplateClient.findByDocumentTypeCode(
        documentTypeCode,
      );

    const signingSession =
      await this.docusignService.createEmbeddedSigningSession({
        templateId: documentTemplate.documentTemplate.templateCode,
        roleName: 'Agent',
        signerEmail: agentEmail,
        signerName: agentName,
        signerClientUserId: `agent-${agreementId}`,
        returnUrl,
      });

    await this.documentClient.create({
      documentName: documentType.documentType.documentTypeName,
      documentTypeId: documentType.documentType.id,
      documentTemplateId: documentTemplate.documentTemplate.id,
      businessType: BusinessType.BROKERAGE,
      businessTransactionId: agreementId,
      status: 'CREATED',
      docDataJson: JSON.stringify({
        envelopeId: signingSession.envelopeId,
        agreementId,
      }),
      hidden: false,
      createdBy: user.id,
    });

    return signingSession;
  }

  async getAgreementPreview(
    envelopeId: string,
  ): Promise<DocusignEnvelopePreviewResponse> {
    this.logger.log(`Getting preview for envelopeId: ${envelopeId}`);

    const htmlPreview =
      await this.docusignService.createResponsiveHtmlPreview(envelopeId);

    return {
      envelopeId,
      htmlPreview,
    };
  }

  async createDraftPreview(
    request: CreateDraftPreviewRequest,
  ): Promise<{ envelopeId: string }> {
    const { buyerName, lastName, buyerEmail, existingEnvelopeId, dataChanged } =
      request;

    const fullName = `${buyerName} ${lastName}`.trim();

    this.logger.log(
      `Draft preview for: ${fullName} (${buyerEmail}), existing: ${existingEnvelopeId}, changed: ${dataChanged}`,
    );

    let envelopeId: string;

    if (existingEnvelopeId) {
      if (dataChanged) {
        // Data changed - update existing draft
        try {
          await this.docusignService.updateDraftEnvelope(
            existingEnvelopeId,
            fullName,
            buyerEmail,
          );
          envelopeId = existingEnvelopeId;
          this.logger.log(`Updated draft envelope: ${envelopeId}`);
        } catch (error) {
          // Update failed, create new
          const errorMessage =
            error instanceof Error ? error.message : String(error);
          this.logger.warn(
            `Could not update envelope, creating new: ${errorMessage}`,
          );
          envelopeId = await this.docusignService.createDraftEnvelope({
            templateId: this.baaTemplateId,
            roleName: 'Buyer 1',
            signerEmail: buyerEmail,
            signerName: fullName,
            signerClientUserId: `buyer-draft-${Date.now()}`,
            returnUrl: '',
          });
          this.logger.log(`Created new draft: ${envelopeId}`);
        }
      } else {
        // No changes - reuse existing
        envelopeId = existingEnvelopeId;
        this.logger.log(`Reusing envelope: ${envelopeId}`);
      }
    } else {
      // No existing envelope - create new
      envelopeId = await this.docusignService.createDraftEnvelope({
        templateId: this.baaTemplateId,
        roleName: 'Buyer 1',
        signerEmail: buyerEmail,
        signerName: fullName,
        signerClientUserId: `buyer-draft-${Date.now()}`,
        returnUrl: '',
      });
      this.logger.log(`Created new draft: ${envelopeId}`);
    }

    return { envelopeId };
  }

  async getEnvelopeDocument(envelopeId: string): Promise<Buffer> {
    this.logger.log(`Getting PDF for envelope: ${envelopeId}`);
    return this.docusignService.getDocument(envelopeId);
  }
}
