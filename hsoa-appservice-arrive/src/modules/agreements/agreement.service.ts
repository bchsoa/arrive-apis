import {
  GetUserResponse,
  User,
  UserClient,
  CommunicationConsentClient,
} from '@hsoa/hsoa-api-auth';
import {
  Injectable,
  Logger,
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { PhmLambdaClient } from '../../clients/phm-lambda.client';
import { ConfigService } from '@hsoa/hsoa-library-config';
// import { Agent } from './models/agent.model';
import { CreateAgreementRequest } from './models/input/create-agreement.request';
import { UpdateAgreementRequest } from './models/input/update-agreement.request';
import { CreateBuyerRequest } from './models/input/create-buyer.request';

/** Shared agreement data type for create/update operations */
type AgreementRequestData = CreateAgreementRequest | UpdateAgreementRequest;
import { CreateCoBuyerRequest } from './models/input/create-cobuyer.request';
import { BuyerDeliveryPreference } from './models/input/send-links.request';
import { SubmitMortgageQuestionnaireRequest } from './models/input/submit-mortgage-questionnaire.request';
import { SubmitMortgageQuestionnaireResponse } from './models/output/submit-mortgage-questionnaire.response';
import {
  AgentFieldLabels,
  BuyerFieldLabels,
  CoBuyerFieldLabels,
} from './constants/docusign-tab-labels';
import { CreateAgreementResponse } from './models/output/create.agreement.response';
import { UpdateAgreementResponse } from './models/output/update.agreement.response';
import { BuyerSummary } from './models/buyer-summary.model';
import { GetAgreementsResponse } from './models/output/get.agreements.response';
import { GetAgreementResponse } from './models/output/get.agreement.response';
import {
  unhash,
  extractBuyerUserIdAndTransaction,
  withMicroserviceErrorHandling,
  hash,
} from '@hsoa/hsoa-library-commons';
import {
  AgentClient,
  BrokerageTransaction,
  BrokerageTransactionClient,
  Agent,
  CreatePartyRequest,
  UpdatePartyRequest,
  GetBrokerageTransactionResponse,
  GetBrokerageTransactionsResponse,
  GetPartiesResponse,
  Party,
  PartyClient,
  PartyType,
  TransactionStatus,
} from '@hsoa/hsoa-api-brokerage';
import {
  BusinessType,
  CreateDocumentResponse,
  CreateDocumentSignerResponse,
  DocumentClient,
  DocumentSignerClient,
  DocumentTemplateClient,
  DocumentTypeClient,
  DocumentTypeCode,
  GetDocumentSignersResponse,
  GetDocumentsResponse,
  SignerRole,
} from '@hsoa/hsoa-api-documents';
import {
  EmailClient,
  EmailRecipientModel,
  EmailTemplate,
  SendEmailResponse,
  SmsClient,
  SmsRecipientModel,
  SmsTemplate,
  SendSmsResponse,
} from '@hsoa/hsoa-api-messaging';
import { AuthContextService } from '@hsoa/hsoa-library-auth';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import {
  DocusignService,
  SignerTabs,
} from '../esign/services/docusign.service';
import { AgreementResponseConverter } from './converters/agreement-response.converter';
import { DocusignSessionResponse } from './models/output/docusign-session.response';
import { buildTextTabs } from './utils/tab-builder.util';

@Injectable()
export class AgreementService {
  private readonly baaTemplateId: string;
  private readonly numCoBuyersAllowed: number;

  constructor(
    private readonly partyClient: PartyClient,
    private readonly transactionClient: BrokerageTransactionClient,
    private readonly userClient: UserClient,
    private readonly consentClient: CommunicationConsentClient,
    private readonly docusignService: DocusignService,
    private readonly configService: ConfigService,
    private readonly emailClient: EmailClient,
    private readonly smsClient: SmsClient,
    private readonly authContextService: AuthContextService,
    private readonly documentClient: DocumentClient,
    private readonly documentTypeClient: DocumentTypeClient,
    private readonly documentTemplateClient: DocumentTemplateClient,
    private readonly documentSignerClient: DocumentSignerClient,
    private readonly logger: LoggerService,
    private readonly phmLambdaClient: PhmLambdaClient,
    private readonly agentClient: AgentClient,
    private readonly agreementResponseConverter: AgreementResponseConverter,
  ) {
    const docusignConfig = this.configService.getDocuSignConfig('arrive');
    this.baaTemplateId = docusignConfig.baaTemplateId;
    this.numCoBuyersAllowed = docusignConfig.numCoBuyersAllowed;
    Logger.log(
      `AgreementService initialized with template ID: ${this.baaTemplateId}, num co-buyers: ${this.numCoBuyersAllowed}`,
      AgreementService.name,
    );
  }
  async create(
    request: CreateAgreementRequest,
  ): Promise<CreateAgreementResponse> {
    const user = this.validateAgentProfile(this.authContextService.getUser());

    const { buyerRequest, coBuyerRequests } =
      this.buildCreatePartyRequests(request);

    const transactionId = await this.createBrokerageTransaction(
      user,
      buyerRequest,
      coBuyerRequests,
      request,
    );

    const parties = await this.fetchTransactionParties(transactionId);

    const buyers = this.buildBuyerSummaries(
      parties.primaryBuyerParty,
      parties.coBuyerParties,
      request,
      transactionId,
    );

    // Skip DocuSign envelope creation for draft agreements
    let envelopeId: string | undefined;
    let documents: { documentId: string; name: string; pageCount: number }[] =
      [];

    if (!request.isDraft) {
      const envelopeResult = await this.createEnvelopeForTransaction(
        user,
        request,
        parties.primaryBuyerParty,
        parties.coBuyerParties,
        transactionId,
      );
      envelopeId = envelopeResult.envelopeId;
      documents = envelopeResult.documents;

      await this.createDocumentAndSigners(
        envelopeId,
        transactionId,
        parties.allParties,
        buyers,
        user,
        documents,
      );

      this.logger.info(
        `[CreateAgreement] Created agreement with ${buyers.length} buyer(s) for transaction ${transactionId}`,
        AgreementService.name,
      );
    } else {
      this.logger.info(
        `[CreateAgreement] Saved draft agreement with ${buyers.length} buyer(s) for transaction ${transactionId} (no DocuSign envelope)`,
        AgreementService.name,
      );
    }

    return {
      transactionId,
      buyers,
      envelopeId,
      documents,
    };
  }

  async update(
    transactionId: string,
    request: UpdateAgreementRequest,
  ): Promise<UpdateAgreementResponse> {
    const user = this.validateAgentProfile(this.authContextService.getUser());

    const { buyerRequest, coBuyerRequests } =
      this.buildUpdatePartyRequests(request);

    this.logger.info(
      `[UpdateAgreement] Updating draft transaction ${transactionId}`,
      AgreementService.name,
    );

    await this.updateBrokerageTransaction(
      user,
      transactionId,
      buyerRequest,
      coBuyerRequests,
      request,
    );

    const parties = await this.fetchTransactionParties(transactionId);

    const buyers = this.buildBuyerSummaries(
      parties.primaryBuyerParty,
      parties.coBuyerParties,
      request,
      transactionId,
    );

    // Skip DocuSign envelope creation for draft agreements
    let envelopeId: string | undefined;
    let documents: { documentId: string; name: string; pageCount: number }[] =
      [];

    if (!request.isDraft) {
      const envelopeResult = await this.createEnvelopeForTransaction(
        user,
        request,
        parties.primaryBuyerParty,
        parties.coBuyerParties,
        transactionId,
      );
      envelopeId = envelopeResult.envelopeId;
      documents = envelopeResult.documents;

      await this.createDocumentAndSigners(
        envelopeId,
        transactionId,
        parties.allParties,
        buyers,
        user,
        documents,
      );

      this.logger.info(
        `[UpdateAgreement] Updated agreement with ${buyers.length} buyer(s) for transaction ${transactionId}`,
        AgreementService.name,
      );
    } else {
      this.logger.info(
        `[UpdateAgreement] Updated draft agreement with ${buyers.length} buyer(s) for transaction ${transactionId} (no DocuSign envelope)`,
        AgreementService.name,
      );
    }

    return {
      transactionId,
      buyers,
      envelopeId,
      documents,
    };
  }

  async findAll(): Promise<GetAgreementsResponse> {
    // Get the authenticated user's database ID (not Cognito sub) to filter transactions
    // Agent.userId stores user.id (database UUID), not the Cognito sub
    const user = this.authContextService.getUser();

    if (!user) {
      throw new ConflictException(
        'Current user not found in authentication context',
      );
    }

    const agentUserId = user.id;

    // Get transactions for the authenticated agent only
    const transactionsResponse =
      await withMicroserviceErrorHandling<GetBrokerageTransactionsResponse>(
        () => this.transactionClient.findAll(agentUserId),
        'Failed to retrieve transactions',
        this.logger,
        AgreementService.name,
      );

    // Build agreements for each transaction
    const agreements: GetAgreementResponse[] = [];
    for (const transaction of transactionsResponse.transactions) {
      try {
        const agreement = await this.buildAgreementFromTransaction(transaction);
        agreements.push(agreement);
      } catch (error) {
        // Log error but continue processing other transactions
        this.logger.error(
          `Failed to build agreement for transaction ${transaction.id}: ${error}`,
          undefined,
          AgreementService.name,
        );
      }
    }

    return { agreements };
  }

  async findOne(id: string): Promise<GetAgreementResponse> {
    this.logger.info(
      `[FindOne] Looking up agreement by hash`,
      AgreementService.name,
    );

    // Decode the hash to get buyer and transaction IDs
    let buyerUserId: string;
    let transactionId: string;

    try {
      const decoded = unhash(id);
      [buyerUserId, transactionId] = extractBuyerUserIdAndTransaction(decoded);
      this.logger.info(
        `[FindOne] Decoded - buyerId: ${buyerUserId}, transactionId: ${transactionId}`,
        AgreementService.name,
      );
    } catch (error) {
      this.logger.error(
        `[FindOne] Failed to decode hash ${id}: ${error instanceof Error ? error.message : String(error)}`,
        error instanceof Error ? error.stack : String(error),
        AgreementService.name,
      );
      throw new BadRequestException('Invalid or malformed agreement ID');
    }

    const brokerageTransactionResponse =
      await withMicroserviceErrorHandling<GetBrokerageTransactionResponse>(
        () => this.transactionClient.findOne(transactionId),
        `Transaction with ID ${transactionId} not found`,
        this.logger,
        AgreementService.name,
      );

    const partiesResponse =
      await withMicroserviceErrorHandling<GetPartiesResponse>(
        () => this.partyClient.findByTransactionId(transactionId),
        `Parties with ID ${transactionId} not found`,
        this.logger,
        AgreementService.name,
      );

    this.logger.info(
      `[FindOne] Found ${partiesResponse.parties.length} parties for transaction`,
      AgreementService.name,
    );

    // Find the party whose userId matches the buyerId from the hash
    // This works for both primary buyers (BUYER) and co-buyers (COBUYER)
    const buyerParty: Party | undefined = partiesResponse.parties.find(
      (p) => p.userId === buyerUserId,
    );

    const agentParty: Party | undefined = partiesResponse.parties.find(
      (p) => p.partyType === PartyType.BUYER_AGENT,
    );

    if (!buyerParty) {
      this.logger.error(
        `[FindOne] No party found with userId ${buyerUserId}. Available: ${JSON.stringify(
          partiesResponse.parties.map((p) => ({
            id: p.id,
            oderId: p.userId,
            type: p.partyType,
          })),
        )}`,
        undefined,
        AgreementService.name,
      );
      throw new BadRequestException(
        `Buyer party not found for transaction ${transactionId}`,
      );
    }

    // Verify the matched party is a buyer type (BUYER or COBUYER)
    if (
      buyerParty.partyType !== PartyType.BUYER &&
      buyerParty.partyType !== PartyType.COBUYER
    ) {
      this.logger.error(
        `[FindOne] Party ${buyerParty.id} has type ${buyerParty.partyType}, expected BUYER or COBUYER`,
        undefined,
        AgreementService.name,
      );
      throw new BadRequestException(
        `Invalid party type for transaction ${transactionId}`,
      );
    }

    this.logger.info(
      `[FindOne] Found ${buyerParty.partyType} party: ${buyerParty.id}`,
      AgreementService.name,
    );

    if (!agentParty) {
      this.logger.error(
        `[FindOne] No BUYER_AGENT party found`,
        undefined,
        AgreementService.name,
      );
      throw new BadRequestException(
        `Buyer agent not found for transaction ${transactionId}`,
      );
    }

    const response: GetAgreementResponse =
      await this.buildAgreementFromTransaction(
        brokerageTransactionResponse.transaction,
        buyerUserId,
      );

    const envelopeId = brokerageTransactionResponse.transaction.envelopeId;
    response.envelopeId = envelopeId ?? undefined;

    return response;
  }

  remove(id: number) {
    return `This action removes a #${id} agreement`;
  }

  async sendLink(hashedId: string): Promise<void> {
    this.logger.info(
      `[SendLink] Starting sendLink for hashedId: ${hashedId}`,
      AgreementService.name,
    );

    const expandedId = extractBuyerUserIdAndTransaction(unhash(hashedId));
    this.logger.info(
      `[SendLink] Expanded ID - buyerId: ${expandedId[0]}, transactionId: ${expandedId[1]}`,

      AgreementService.name,
    );

    const transaction = await withMicroserviceErrorHandling(
      () => this.transactionClient.findOne(expandedId[1]),
      `Failed to retrieve transaction ${expandedId[1]}`,
      this.logger,
      AgreementService.name,
    );

    const brokerageName: string =
      transaction.transaction.office?.company?.name ?? '';

    this.logger.debug(
      `[SendLink] Found transaction: ${transaction.transaction.id}`,
      AgreementService.name,
    );

    const agreement = await this.buildAgreementFromTransaction(
      transaction.transaction,
    );
    this.logger.debug(
      `[SendLink] Built agreement for buyer: ${agreement.buyer.firstName} ${agreement.buyer.lastName} (${agreement.buyer.email})`,
      AgreementService.name,
    );
    this.logger.debug(
      `[SendLink] Agent: ${agreement.agent.firstName} ${agreement.agent.lastName} (${agreement.agent.email})`,
      AgreementService.name,
    );

    const recipient: EmailRecipientModel = {
      firstName: agreement.buyer.firstName,
      lastName: agreement.buyer.lastName,
      emailAddress: agreement.buyer.email,
      partyId: agreement.buyer.id,
    };

    const sender: EmailRecipientModel = {
      firstName: agreement.agent.firstName,
      lastName: agreement.agent.lastName,
      emailAddress: agreement.agent.email,
    };

    const buyerAppUrl = `${this.configService.getAppUrl('buyer')}/#/${hashedId}`;
    this.logger.info(
      `[SendLink] Buyer app URL: ${buyerAppUrl}`,
      AgreementService.name,
    );
    this.logger.info(
      `[SendLink] Sending email via SendGrid...`,
      AgreementService.name,
    );
    this.logger.info(
      `[SendLink] Template: ${EmailTemplate.BUYER_ARRIVE_APP_LINK}`,
      AgreementService.name,
    );
    this.logger.info(
      `[SendLink] To: ${recipient.emailAddress}`,
      AgreementService.name,
    );
    this.logger.info(
      `[SendLink] From: ${sender.emailAddress}`,
      AgreementService.name,
    );

    // need to get agent

    const res: SendEmailResponse = await withMicroserviceErrorHandling(
      () =>
        this.emailClient.sendTemplatedEmail({
          recipient,
          sender,
          template: EmailTemplate.BUYER_ARRIVE_APP_LINK,
          data: {
            url: buyerAppUrl,
            agentFirstName: agreement.agent.firstName,
            agentLastName: agreement.agent.lastName,
            agentPhoneNumber: agreement.agent.phone || '',
            agentEmail: agreement.agent.email || '',
            brokerageName: brokerageName,
          },
        }),
      `Failed to send email to ${recipient.emailAddress}`,
      this.logger,
      AgreementService.name,
    );
    this.logger.info(
      `[SendLink] Email sent successfully! Response: ${JSON.stringify(res)}`,
      AgreementService.name,
    );
  }

  async sendLinks(
    transactionId: string,
    deliveries: Array<BuyerDeliveryPreference>,
  ): Promise<void> {
    this.logger.debug(
      `[SendLinks] Starting sendLinks for transaction ${transactionId} with ${deliveries.length} delivery preferences`,
      AgreementService.name,
    );

    const transaction =
      await withMicroserviceErrorHandling<GetBrokerageTransactionResponse>(
        () => this.transactionClient.findOne(transactionId),
        `Transaction with ID ${transactionId} not found`,
        this.logger,
        AgreementService.name,
      );

    const brokerageName: string =
      transaction.transaction.office?.company?.name ?? '';

    // Get all parties for this transaction
    const partiesResponse =
      await withMicroserviceErrorHandling<GetPartiesResponse>(
        () => this.partyClient.findByTransactionId(transactionId),
        `Parties for transaction ${transactionId} not found`,
        this.logger,
        AgreementService.name,
      );

    // Find the agent party
    const agentParty = partiesResponse.parties.find(
      (p) => p.partyType === PartyType.BUYER_AGENT,
    );

    if (!agentParty) {
      throw new BadRequestException(
        `Buyer agent not found for transaction ${transactionId}`,
      );
    }

    // Verify the authenticated agent owns this transaction
    const user = this.authContextService.getUser();
    if (!agentParty || agentParty.userId !== user?.id) {
      throw new ForbiddenException('Not authorized to access this transaction');
    }

    // Get agent user details for sender info
    const agentUser = await withMicroserviceErrorHandling<GetUserResponse>(
      () => this.userClient.findOne(agentParty.userId),
      `Agent user with ID ${agentParty.userId} not found`,
      this.logger,
      AgreementService.name,
    );

    if (!agentUser.user.firstName || !agentUser.user.lastName) {
      throw new BadRequestException(
        'Agent profile is incomplete. Please complete your profile with first and last name before sending links.',
      );
    }

    const sender: EmailRecipientModel = {
      firstName: agentUser.user.firstName,
      lastName: agentUser.user.lastName,
      emailAddress: agentUser.user.email || '',
    };

    // Track delivery results
    const failures: Array<{ partyId: string; email: string; error: string }> =
      [];

    // Process each delivery preference sequentially
    for (let i = 0; i < deliveries.length; i++) {
      const delivery = deliveries[i];
      this.logger.info(
        `[SendLinks] [${i + 1}/${deliveries.length}] START processing delivery for partyId ${delivery.partyId}: email=${delivery.sendEmail}, sms=${delivery.sendSms}`,
        AgreementService.name,
      );

      // Find the buyer party
      const buyerParty = partiesResponse.parties.find(
        (p) => p.id === delivery.partyId,
      );

      if (!buyerParty) {
        this.logger.warn(
          `[SendLinks] Party with ID ${delivery.partyId} not found, skipping`,
          AgreementService.name,
        );
        continue;
      }

      // Get buyer user details
      const buyerUser = await withMicroserviceErrorHandling<GetUserResponse>(
        () => this.userClient.findOne(buyerParty.userId),
        `Buyer user with ID ${buyerParty.userId} not found`,
        this.logger,
        AgreementService.name,
      );

      // Generate the hashedId for this buyer (using userId, not party id)
      const hashedId = hash(
        `buyerId:${buyerParty.userId}+transactionId:${transactionId}`,
      );

      const buyerAppUrl = `${this.configService.getAppUrl('buyer')}/#/${hashedId}`;
      this.logger.info(
        `[SendLinks] Buyer ${buyerUser.user.firstName} ${buyerUser.user.lastName} app URL: ${buyerAppUrl}`,
        AgreementService.name,
      );

      // Send email if requested
      if (delivery.sendEmail) {
        const recipient: EmailRecipientModel = {
          firstName: buyerUser.user.firstName || '',
          lastName: buyerUser.user.lastName || '',
          emailAddress: buyerUser.user.email || '',
          partyId: buyerParty.id,
        };

        this.logger.info(
          `[SendLinks] [${i + 1}/${deliveries.length}] Sending email to ${recipient.emailAddress}...`,
          AgreementService.name,
        );

        try {
          this.logger.info(
            `[SendLinks] [${i + 1}/${deliveries.length}] BEFORE await sendTemplatedEmail`,
            AgreementService.name,
          );
          const res: SendEmailResponse = await withMicroserviceErrorHandling(
            () =>
              this.emailClient.sendTemplatedEmail({
                recipient,
                sender,
                template: EmailTemplate.BUYER_ARRIVE_APP_LINK,
                data: {
                  url: buyerAppUrl,
                  agentFirstName: agentUser.user.firstName!,
                  agentLastName: agentUser.user.lastName!,
                  agentPhoneNumber: agentUser.user.phone || '',
                  agentEmail: agentUser.user.email || '',
                  brokerageName: brokerageName,
                },
              }),
            `Failed to send email to ${recipient.emailAddress}`,
            this.logger,
            AgreementService.name,
          );
          this.logger.info(
            `[SendLinks] [${i + 1}/${deliveries.length}] AFTER await - success. Response: ${JSON.stringify(res)}`,
            AgreementService.name,
          );
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : String(error);
          failures.push({
            partyId: delivery.partyId,
            email: recipient.emailAddress,
            error: errorMessage,
          });
          // Continue with other deliveries even if one fails
        }
      }

      // Send SMS if requested
      if (delivery.sendSms) {
        const buyerPhone = buyerUser.user.phone;

        if (!buyerPhone) {
          this.logger.warn(
            `[SendLinks] [${i + 1}/${deliveries.length}] Cannot send SMS - no phone number for ${buyerUser.user.email}`,
            AgreementService.name,
          );
        } else {
          const smsRecipient: SmsRecipientModel = {
            firstName: buyerUser.user.firstName || '',
            lastName: buyerUser.user.lastName || '',
            phone: buyerPhone,
            partyId: buyerParty.id,
          };

          const smsSender: SmsRecipientModel = {
            firstName: agentUser.user.firstName,
            lastName: agentUser.user.lastName,
            phone: agentUser.user.phone || '',
          };

          this.logger.info(
            `[SendLinks] [${i + 1}/${deliveries.length}] Sending SMS to ${smsRecipient.phone}...`,
            AgreementService.name,
          );

          try {
            this.logger.info(
              `[SendLinks] [${i + 1}/${deliveries.length}] BEFORE await sendSmsTemplate`,
              AgreementService.name,
            );
            const smsRes: SendSmsResponse = await withMicroserviceErrorHandling(
              () =>
                this.smsClient.sendSmsTemplate({
                  recipient: smsRecipient,
                  sender: smsSender,
                  template: SmsTemplate.BUYER_ARRIVE_APP_LINK,
                  data: {
                    url: buyerAppUrl,
                    brokerageName: brokerageName,
                  },
                }),
              `Failed to send SMS to ${smsRecipient.phone}`,
              this.logger,
              AgreementService.name,
            );
            this.logger.info(
              `[SendLinks] [${i + 1}/${deliveries.length}] AFTER await - SMS success. Response status: ${smsRes.status}`,
              AgreementService.name,
            );
          } catch (error) {
            const errorMessage =
              error instanceof Error ? error.message : String(error);
            failures.push({
              partyId: delivery.partyId,
              email: smsRecipient.phone, // Reusing email field for phone in error tracking
              error: `SMS failed: ${errorMessage}`,
            });
            // Continue with other deliveries even if one fails
          }
        }
      }
    }

    // If any deliveries failed, throw an error
    if (failures.length > 0) {
      const failedEmails = failures.map((f) => f.email).join(', ');
      const failureDetails = failures
        .map((f) => `${f.email}: ${f.error}`)
        .join('; ');
      this.logger.error(
        `[SendLinks] Completed with ${failures.length} failure(s) for transaction ${transactionId}: ${failureDetails}`,
        undefined,
        AgreementService.name,
      );
      throw new BadRequestException(`Failed to send links to: ${failedEmails}`);
    }

    this.logger.info(
      `[SendLinks] Completed sendLinks successfully for transaction ${transactionId}`,
      AgreementService.name,
    );
  }

  async initiateBuyerSigning(
    hash: string,
    returnUrl: string,
    origin?: string,
  ): Promise<DocusignSessionResponse> {
    // Decode the hash to get buyer and transaction IDs (same as findOne)
    let buyerUserId: string;
    let transactionId: string;

    try {
      const decoded = unhash(hash);
      [buyerUserId, transactionId] = extractBuyerUserIdAndTransaction(decoded);
      this.logger.info(
        `[InitiateBuyerSigning] Decoded hash - buyerId: ${buyerUserId}, transactionId: ${transactionId}`,
        AgreementService.name,
      );
    } catch {
      this.logger.error(
        `[InitiateBuyerSigning] Failed to decode hash`,
        undefined,
        AgreementService.name,
      );
      throw new BadRequestException('Invalid or malformed agreement hash');
    }

    // Look up buyer info from the database
    const buyerResponse = await withMicroserviceErrorHandling<GetUserResponse>(
      () => this.userClient.findOne(buyerUserId),
      `Buyer with ID ${buyerUserId} not found`,
      this.logger,
      AgreementService.name,
    );
    const buyer = buyerResponse.user;

    this.logger.info(
      `[InitiateBuyerSigning] Initiating buyer signing for transaction ${transactionId} by ${buyer.email} (buyerUserId: ${buyerUserId})`,
      AgreementService.name,
    );

    // Get the transaction to retrieve the existing envelope ID
    const transactionResponse =
      await withMicroserviceErrorHandling<GetBrokerageTransactionResponse>(
        () => this.transactionClient.findOne(transactionId),
        `Transaction with ID ${transactionId} not found`,
        this.logger,
        AgreementService.name,
      );

    const envelopeId = transactionResponse.transaction.envelopeId;

    if (!envelopeId) {
      throw new BadRequestException(
        `Transaction ${transactionId} has no envelope. The agent must create and sign the agreement first.`,
      );
    }

    this.logger.info(
      `[InitiateBuyerSigning] Using existing envelope ${envelopeId} for transaction ${transactionId}`,
      AgreementService.name,
    );

    // Create signing session using EXISTING envelope (not a new one)
    // clientUserId must match what was used when creating the envelope (buyer-{buyerId})
    const signingSession =
      await this.docusignService.createSigningSessionForEnvelope({
        envelopeId,
        signerEmail: buyer.email,
        signerName: `${buyer.firstName} ${buyer.lastName}`,
        signerClientUserId: `buyer-${buyerUserId}`,
        returnUrl,
        origin,
      });

    return {
      signingUrl: signingSession.signingUrl,
      envelopeId,
      expiresAt: signingSession.expiresAt,
    };
  }

  async initiateAgentSigning(
    agreementId: string,
    returnUrl: string,
    origin?: string,
  ): Promise<DocusignSessionResponse> {
    const user: User | undefined = this.authContextService.getUser();
    if (!user) {
      throw new BadRequestException(
        'Current user not found in authentication context',
      );
    }

    if (!user.firstName || !user.lastName) {
      throw new ConflictException(
        'Agent profile is incomplete. Please complete your profile with first and last name before signing agreements.',
      );
    }

    // agreementId is the transactionId (UUID) as returned by findAll()
    const transactionId = agreementId;

    const agentEmail = user.email;
    const agentName = `${user.firstName} ${user.lastName}`.trim();

    this.logger.info(
      `[InitiateAgentSigning] Initiating agent signing for transaction ${transactionId} by ${agentEmail}`,
      AgreementService.name,
    );

    // Get the transaction to retrieve the existing envelope ID
    const transactionResponse =
      await withMicroserviceErrorHandling<GetBrokerageTransactionResponse>(
        () => this.transactionClient.findOne(transactionId),
        `Transaction with ID ${transactionId} not found`,
        this.logger,
        AgreementService.name,
      );

    // Verify the authenticated agent owns this transaction
    const partiesResponse =
      await withMicroserviceErrorHandling<GetPartiesResponse>(
        () => this.partyClient.findByTransactionId(transactionId),
        `Parties for transaction ${transactionId} not found`,
        this.logger,
        AgreementService.name,
      );
    const agentParty = partiesResponse.parties.find(
      (p) => p.partyType === PartyType.BUYER_AGENT,
    );
    if (!agentParty || agentParty.userId !== user.id) {
      throw new ForbiddenException('Not authorized to access this transaction');
    }

    const envelopeId = transactionResponse.transaction.envelopeId;

    if (!envelopeId) {
      throw new BadRequestException(
        `Transaction ${transactionId} has no envelope. Create the agreement first.`,
      );
    }

    this.logger.info(
      `[InitiateAgentSigning] Using existing envelope ${envelopeId} for transaction ${transactionId}`,
      AgreementService.name,
    );

    // Create signing session using EXISTING envelope (not a new one)
    const signingSession =
      await this.docusignService.createSigningSessionForEnvelope({
        envelopeId,
        signerEmail: agentEmail,
        signerName: agentName,
        signerClientUserId: `agent-${user.id}`,
        returnUrl,
        origin,
      });

    return {
      signingUrl: signingSession.signingUrl,
      envelopeId,
      expiresAt: signingSession.expiresAt,
    };
  }

  async getEnvelopeDocument(envelopeId: string): Promise<Buffer> {
    this.logger.info(
      `Getting PDF for envelope: ${envelopeId}`,
      AgreementService.name,
    );
    return this.docusignService.getDocument(envelopeId);
  }

  /**
   * Validates that the agent profile is complete
   * @throws BadRequestException if user not found
   * @throws ConflictException if profile incomplete
   */
  private validateAgentProfile(user: User | undefined): User {
    if (!user) {
      throw new BadRequestException(
        'Current user not found in authentication context',
      );
    }

    if (!user.firstName || !user.lastName) {
      throw new ConflictException(
        'Agent profile is incomplete. Please complete your profile with first and last name before creating agreements.',
      );
    }

    return user;
  }

  /**
   * Builds create party requests for buyer and co-buyers
   */
  private buildCreatePartyRequests(request: CreateAgreementRequest): {
    buyerRequest: CreatePartyRequest;
    coBuyerRequests: CreatePartyRequest[];
  } {
    const buyerRequest: CreatePartyRequest = {
      firstName: request.buyer.firstName,
      lastName: request.buyer.lastName,
      email: request.buyer.email,
      phone: request.buyer.phone,
      address1: request.buyer.addressOne,
      address2: request.buyer.addressTwo,
      city: request.buyer.city,
      state: request.buyer.state,
      postalCode: request.buyer.postalCode,
      partyType: PartyType.BUYER,
    };

    const coBuyerRequests: CreatePartyRequest[] = (
      request.buyer.coBuyers || []
    ).map((coBuyer) => ({
      firstName: coBuyer.firstName,
      lastName: coBuyer.lastName,
      email: coBuyer.email,
      phone: coBuyer.phone,
      address1: coBuyer.addressOne,
      address2: coBuyer.addressTwo,
      city: coBuyer.city,
      state: coBuyer.state,
      postalCode: coBuyer.postalCode,
      partyType: PartyType.COBUYER,
    }));

    return { buyerRequest, coBuyerRequests };
  }

  /**
   * Builds update party requests for buyer and co-buyers
   */
  private buildUpdatePartyRequests(request: UpdateAgreementRequest): {
    buyerRequest: UpdatePartyRequest;
    coBuyerRequests: UpdatePartyRequest[];
  } {
    const buyerRequest: UpdatePartyRequest = {
      firstName: request.buyer.firstName,
      lastName: request.buyer.lastName,
      email: request.buyer.email,
      phone: request.buyer.phone,
      address1: request.buyer.addressOne,
      address2: request.buyer.addressTwo,
      city: request.buyer.city,
      state: request.buyer.state,
      postalCode: request.buyer.postalCode,
      partyType: PartyType.BUYER,
      id: request.buyer.partyId,
    };

    const coBuyerRequests: UpdatePartyRequest[] = (
      request.buyer.coBuyers || []
    ).map((coBuyer) => ({
      firstName: coBuyer.firstName,
      lastName: coBuyer.lastName,
      email: coBuyer.email,
      phone: coBuyer.phone,
      address1: coBuyer.addressOne,
      address2: coBuyer.addressTwo,
      city: coBuyer.city,
      state: coBuyer.state,
      postalCode: coBuyer.postalCode,
      partyType: PartyType.COBUYER,
      id: coBuyer.partyId,
    }));

    return { buyerRequest, coBuyerRequests };
  }

  /**
   * Creates the brokerage transaction with all parties
   * @returns transaction ID
   */
  private async createBrokerageTransaction(
    user: User,
    buyerRequest: CreatePartyRequest,
    coBuyerRequests: CreatePartyRequest[],
    request: CreateAgreementRequest,
  ): Promise<string> {
    const response = await withMicroserviceErrorHandling(
      () =>
        this.transactionClient.create({
          agentId: user.id,
          parties: [buyerRequest, ...coBuyerRequests],
          commission: request.commission,
          commissionBasedOn: request.commissionBasedOn,
          commissionFee: request.commissionFee,
          commissionOtherAmount: request.commissionOtherAmount,
          startDate: request.startDate,
          endDate: request.endDate,
          state: request.state,
          data: '',
          isDraft: request.isDraft,
          agentToBuyerNotes: request.agentToBuyerNotes,
        }),
      'Failed to create brokerage transaction',
      this.logger,
      AgreementService.name,
    );

    if (!response || !response.id) {
      throw new BadRequestException('Could not create Agreement');
    }

    const transactionResponse =
      await withMicroserviceErrorHandling<GetBrokerageTransactionResponse>(
        () => this.transactionClient.findOne(response.id),
        `Transaction with ID ${response.id} not found`,
        this.logger,
        AgreementService.name,
      );

    return transactionResponse.transaction.id;
  }

  /**
   * Updates an existing draft transaction with new buyer/co-buyer info and contract terms
   */
  private async updateBrokerageTransaction(
    user: User,
    transactionId: string,
    buyerRequest: UpdatePartyRequest,
    coBuyerRequests: UpdatePartyRequest[],
    request: AgreementRequestData,
  ): Promise<void> {
    await withMicroserviceErrorHandling<void>(
      () =>
        this.transactionClient.updateDraft(transactionId, {
          agentId: user.id,
          parties: [buyerRequest, ...coBuyerRequests],
          commission: request.commission,
          commissionBasedOn: request.commissionBasedOn,
          commissionFee: request.commissionFee,
          commissionOtherAmount: request.commissionOtherAmount,
          startDate: request.startDate,
          endDate: request.endDate,
          state: request.state,
          data: '',
          isDraft: request.isDraft,
          agentToBuyerNotes: request.agentToBuyerNotes,
        }),
      `Failed to update draft transaction ${transactionId}`,
      this.logger,
      AgreementService.name,
    );
  }

  /**
   * Fetches and organizes all parties for the transaction
   */
  private async fetchTransactionParties(transactionId: string): Promise<{
    primaryBuyerParty: Party | undefined;
    coBuyerParties: Party[];
    allParties: Party[];
  }> {
    const partiesResponse =
      await withMicroserviceErrorHandling<GetPartiesResponse>(
        () => this.partyClient.findByTransactionId(transactionId),
        `Parties for transaction ${transactionId} not found`,
        this.logger,
        AgreementService.name,
      );

    const primaryBuyerParty = partiesResponse.parties.find(
      (p) => p.partyType === PartyType.BUYER,
    );

    const coBuyerParties = partiesResponse.parties.filter(
      (p) => p.partyType === PartyType.COBUYER,
    );

    return {
      primaryBuyerParty,
      coBuyerParties,
      allParties: partiesResponse.parties,
    };
  }

  /**
   * Builds buyer summaries with hashed IDs for all buyers
   */
  private buildBuyerSummaries(
    primaryBuyerParty: Party | undefined,
    coBuyerParties: Party[],
    request: AgreementRequestData,
    transactionId: string,
  ): BuyerSummary[] {
    const buyers: BuyerSummary[] = [];

    if (primaryBuyerParty) {
      buyers.push({
        partyId: primaryBuyerParty.id,
        email: request.buyer.email,
        phone: request.buyer.phone,
        firstName: request.buyer.firstName,
        lastName: request.buyer.lastName,
        isPrimary: true,
        hashedId: hash(
          `buyerId:${primaryBuyerParty.userId}+transactionId:${transactionId}`,
        ),
      });
    }

    const coBuyers = request.buyer.coBuyers || [];
    for (let i = 0; i < coBuyers.length; i++) {
      const coBuyerData = coBuyers[i];
      const partyForCoBuyer = coBuyerParties[i];

      if (partyForCoBuyer) {
        buyers.push({
          partyId: partyForCoBuyer.id,
          email: coBuyerData.email,
          phone: coBuyerData.phone,
          firstName: coBuyerData.firstName,
          lastName: coBuyerData.lastName,
          isPrimary: false,
          hashedId: hash(
            `buyerId:${partyForCoBuyer.userId}+transactionId:${transactionId}`,
          ),
        });
      }
    }

    return buyers;
  }

  /**
   * Creates DocuSign envelope with all signers
   * @returns envelope ID and document metadata
   */
  private async createEnvelopeForTransaction(
    user: User,
    request: AgreementRequestData,
    primaryBuyerParty: Party | undefined,
    coBuyerParties: Party[],
    transactionId: string,
  ): Promise<{
    envelopeId: string | undefined;
    documents: { documentId: string; name: string; pageCount: number }[];
  }> {
    let envelopeId: string | undefined;
    let documents: { documentId: string; name: string; pageCount: number }[] =
      [];

    try {
      const primaryBuyerName =
        `${request.buyer.firstName} ${request.buyer.lastName}`.trim();
      const agentName = `${user.firstName} ${user.lastName}`.trim();
      const agentEmail = user.email;

      this.logger.info(
        `[CreateAgreement] Creating DocuSign envelope with Agent: ${agentEmail}, Buyer: ${request.buyer.email}`,
        AgreementService.name,
      );

      const res = await withMicroserviceErrorHandling(
        () => this.agentClient.findByUserId(user.id),
        `Agent with user ID ${user.id} not found`,
        this.logger,
        AgreementService.name,
      );

      const agentTabs = this.buildAgentTabs(user, res.agent, request);
      const buyerTabs = this.buildBuyerTabs(request.buyer);
      const coBuyers = request.buyer.coBuyers || [];

      const signers = [
        {
          email: agentEmail,
          name: agentName,
          roleName: 'Agent',
          clientUserId: `agent-${user.id}`,
          tabs: agentTabs,
        },
        {
          email: request.buyer.email,
          name: primaryBuyerName,
          roleName: 'Buyer 1',
          clientUserId: `buyer-${primaryBuyerParty?.userId || 'unknown'}`,
          tabs: buyerTabs,
        },
      ];

      coBuyers.forEach((coBuyer, index) => {
        const coBuyerName = `${coBuyer.firstName} ${coBuyer.lastName}`.trim();
        const coBuyerParty = coBuyerParties[index];
        const coBuyerIndex = index + 1; // 1-based index for field labels

        // Build tabs for this specific co-buyer
        const coBuyerTabs: SignerTabs =
          coBuyerIndex <= this.numCoBuyersAllowed
            ? this.buildCoBuyerTabs(coBuyer, coBuyerIndex)
            : {};

        signers.push({
          email: coBuyer.email,
          name: coBuyerName,
          roleName: `Buyer ${index + 2}`,
          clientUserId: `buyer-${coBuyerParty?.userId || `cobuyer-${index}`}`,
          tabs: coBuyerTabs,
        });
      });

      envelopeId = await this.docusignService.createDraftEnvelope({
        templateId: this.baaTemplateId,
        signers,
      });

      this.logger.info(
        `[CreateAgreement] Envelope created: ${envelopeId}`,
        AgreementService.name,
      );

      this.logger.info(
        `Updating Transaction with Envelope ID ${envelopeId}`,
        AgreementService.name,
      );
      await withMicroserviceErrorHandling<void>(
        () =>
          this.transactionClient.update(transactionId, {
            envelopeId: envelopeId,
          }),
        `Unable to update transaction with transactionId ${transactionId}`,
        this.logger,
        AgreementService.name,
      );

      this.logger.info(
        `[CreateAgreement] Fetching document metadata...`,
        AgreementService.name,
      );
      documents = await this.docusignService.listDocuments(envelopeId);

      this.logger.info(
        `[CreateAgreement] Created DocuSign envelope ${envelopeId} with ${documents.length} document(s) for transaction ${transactionId}`,
        AgreementService.name,
      );
    } catch (error) {
      this.logger.error(
        `[CreateAgreement] Failed to create DocuSign envelope for transaction ${transactionId}: ${error instanceof Error ? error.message : String(error)}`,
        error instanceof Error ? error.stack : String(error),
        AgreementService.name,
      );
      throw new BadRequestException(
        `Error creating DocuSign envelope for transaction ${transactionId}`,
      );
    }

    return { envelopeId, documents };
  }

  /**
   * Creates document record and document signers for all parties
   */
  private async createDocumentAndSigners(
    envelopeId: string | undefined,
    transactionId: string,
    allParties: Party[],
    buyers: BuyerSummary[],
    user: User,
    documents: {
      documentId: string;
      name: string;
      pageCount: number;
    }[],
  ): Promise<void> {
    if (!envelopeId) {
      this.logger.warn(
        `[CreateAgreement] Skipping document creation - no envelope ID for transaction ${transactionId}`,
        AgreementService.name,
      );
      return;
    }

    try {
      this.logger.info(
        `[CreateDocumentAndSigners] Step 1: Fetching document type for transaction ${transactionId}`,
        AgreementService.name,
      );
      const documentType = await withMicroserviceErrorHandling(
        () =>
          this.documentTypeClient.findByDocumentTypeCode(
            DocumentTypeCode.BUYER_AGENCY_AGREEMENT,
          ),
        `Failed to fetch document type for transaction ${transactionId}`,
        this.logger,
        AgreementService.name,
      );
      this.logger.info(
        `[CreateDocumentAndSigners] Document type found: ${documentType.documentType.id}`,
        AgreementService.name,
      );

      this.logger.info(
        `[CreateDocumentAndSigners] Step 2: Fetching document template`,
        AgreementService.name,
      );
      const documentTemplate = await withMicroserviceErrorHandling(
        () =>
          this.documentTemplateClient.findByDocumentTypeCode(
            DocumentTypeCode.BUYER_AGENCY_AGREEMENT,
          ),
        `Failed to fetch document template for transaction ${transactionId}`,
        this.logger,
        AgreementService.name,
      );
      this.logger.info(
        `[CreateDocumentAndSigners] Document template found: ${documentTemplate.documentTemplate.id}`,
        AgreementService.name,
      );

      this.logger.info(
        `[CreateDocumentAndSigners] Step 3: Creating document record`,
        AgreementService.name,
      );
      const createDocumentResponse: CreateDocumentResponse =
        await withMicroserviceErrorHandling<CreateDocumentResponse>(
          () =>
            this.documentClient.create({
              documentName: documentType.documentType.documentTypeName,
              documentTypeId: documentType.documentType.id,
              documentTemplateId: documentTemplate.documentTemplate.id,
              businessType: BusinessType.BROKERAGE,
              businessTransactionId: transactionId,
              status: 'CREATED',
              docDataJson: JSON.stringify({
                envelopeId,
                agreementId: transactionId,
              }),
              documentPages: documents.reduce(
                (sum, doc) => sum + doc.pageCount,
                0,
              ),
              hidden: false,
              createdBy: user.id,
            }),
          `Error creating Document for transaction ID ${transactionId}`,
          this.logger,
          AgreementService.name,
        );
      this.logger.info(
        `[CreateDocumentAndSigners] Document created: ${createDocumentResponse.id}`,
        AgreementService.name,
      );

      this.logger.info(
        `[CreateDocumentAndSigners] Step 4: Finding buyer agent party`,
        AgreementService.name,
      );
      const buyerAgent = allParties.find(
        (p) => p.partyType === PartyType.BUYER_AGENT,
      );

      if (!buyerAgent) {
        throw new BadRequestException(
          `Buyer agent not found for transaction ${transactionId}`,
        );
      }
      this.logger.info(
        `[CreateDocumentAndSigners] Buyer agent found: ${buyerAgent.id}`,
        AgreementService.name,
      );

      let signerOrder = 1;

      this.logger.info(
        `[CreateDocumentAndSigners] Step 5: Creating agent document signer`,
        AgreementService.name,
      );
      await withMicroserviceErrorHandling<CreateDocumentSignerResponse>(
        () =>
          this.documentSignerClient.create({
            documentId: createDocumentResponse.id,
            partyId: buyerAgent.id,
            signerName: `${user.firstName} ${user.lastName}`,
            signerEmail: user.email,
            signerPhone: user.phone ?? '',
            signerRole: SignerRole.BUYER_AGENT,
            signerOrder: signerOrder++,
            createdBy: user.id,
          }),
        `Error creating Document Signer for transaction ID ${transactionId}`,
        this.logger,
        AgreementService.name,
      );
      this.logger.info(
        `[CreateDocumentAndSigners] Agent document signer created successfully`,
        AgreementService.name,
      );

      this.logger.info(
        `[CreateDocumentAndSigners] Step 6: Creating ${buyers.length} buyer document signer(s)`,
        AgreementService.name,
      );
      const results = await Promise.allSettled(
        buyers.map((b: BuyerSummary) =>
          withMicroserviceErrorHandling<CreateDocumentSignerResponse>(
            () =>
              this.documentSignerClient.create({
                documentId: createDocumentResponse.id,
                partyId: b.partyId,
                signerOrder: signerOrder++,
                signerName: `${b.firstName} ${b.lastName}`,
                signerEmail: b.email,
                signerPhone: b.phone ?? '',
                signerRole: b.isPrimary ? SignerRole.BUYER : SignerRole.COBUYER,
                createdBy: user.id,
              }),
            `Error creating Document Signer for transaction ID ${transactionId}`,
            this.logger,
            AgreementService.name,
          ),
        ),
      );
      this.logger.info(
        `[CreateDocumentAndSigners] Buyer document signers creation complete`,
        AgreementService.name,
      );

      const failures = results.filter((r) => r.status === 'rejected');
      if (failures.length > 0) {
        this.logger.warn(
          `${failures.length} document signers failed to create`,
          AgreementService.name,
        );
      }
    } catch (error) {
      this.logger.error(
        `[CreateAgreement] Failed to create document and signers for transaction ${transactionId}: ${error instanceof Error ? error.message : String(error)}`,
        error instanceof Error ? error.stack : String(error),
        AgreementService.name,
      );
      this.logger.error(
        `Full error object: ${JSON.stringify(error, null, 2)}`,
        undefined,
        AgreementService.name,
      );

      // Log response details if this is an HTTP error
      const httpError = error as {
        response?: { status: number; data: unknown };
      };
      if (httpError.response) {
        this.logger.error(
          `Response status: ${httpError.response.status}`,
          undefined,
          AgreementService.name,
        );
        this.logger.error(
          `Response data: ${JSON.stringify(httpError.response.data, null, 2)}`,
          undefined,
          AgreementService.name,
        );
      }
    }
  }

  private async buildAgreementFromTransaction(
    transaction: BrokerageTransaction,
    currentBuyerUserId?: string,
  ): Promise<GetAgreementResponse> {
    // Get parties for this transaction
    const partiesResponse =
      await withMicroserviceErrorHandling<GetPartiesResponse>(
        () => this.partyClient.findByTransactionId(transaction.id),
        `Parties for transaction ${transaction.id} not found`,
        this.logger,
        AgreementService.name,
      );

    // Find buyer, co-buyer, and agent parties
    const buyerParty: Party | undefined = partiesResponse.parties.find(
      (p) => p.partyType === PartyType.BUYER,
    );

    const coBuyerParties: Party[] = partiesResponse.parties.filter(
      (p) => p.partyType === PartyType.COBUYER,
    );

    const agentParty: Party | undefined = partiesResponse.parties.find(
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

    // Draft transactions don't have consent records, documents, or signers yet
    if (transaction.status === TransactionStatus.DRAFT) {
      return this.agreementResponseConverter.convertTransactionToAgreementResponse(
        transaction,
        agentParty,
        buyerParty,
        coBuyerParties.map((coBuyerParty) => ({
          coBuyer: coBuyerParty,
          signedAt: undefined,
          tcpaConsentGiven: false,
        })),
        [],
        undefined,
        false,
      );
    }

    const consentGiven = await this.getConsentForBuyer(buyerParty.userId);

    // Fetch documents associated with the brokerage transaction documents
    const documentIds = transaction.brokerageTransactionDocuments.map(
      (txDoc) => txDoc.documentId,
    );
    const documentsResponse =
      await withMicroserviceErrorHandling<GetDocumentsResponse>(
        () => this.documentClient.findByIds(documentIds),
        `Unable to retrieve documents for brokerage transaction ${transaction.id}`,
        this.logger,
        AgreementService.name,
      );

    // Get signedAt for primary buyer from DocumentSigner
    const buyerSignersResponse =
      await withMicroserviceErrorHandling<GetDocumentSignersResponse>(
        () => this.documentSignerClient.findByPartyId(buyerParty.id),
        `DocumentSigner for party ID ${buyerParty.id} not found`,
        this.logger,
        AgreementService.name,
      );
    const buyerSignedAt = buyerSignersResponse.documentSigners.find(
      (signer) => signer.isSigned,
    )?.signedAt;

    const coBuyersWithSignedAt = await Promise.all(
      coBuyerParties.map(async (coBuyerParty) => {
        const coBuyerSignersResponse =
          await this.documentSignerClient.findByPartyId(coBuyerParty.id);
        const coBuyerSignedAt = coBuyerSignersResponse.documentSigners.find(
          (signer) => signer.isSigned,
        )?.signedAt;

        const consentGiven = await this.getConsentForBuyer(coBuyerParty.userId);

        return {
          coBuyer: coBuyerParty,
          signedAt: coBuyerSignedAt,
          tcpaConsentGiven: consentGiven,
        };
      }),
    );

    return this.agreementResponseConverter.convertTransactionToAgreementResponse(
      transaction,
      agentParty,
      buyerParty,
      coBuyersWithSignedAt,
      documentsResponse.documents,
      buyerSignedAt,
      consentGiven,
      currentBuyerUserId,
    );
  }

  private async getConsentForBuyer(id: string): Promise<boolean | null> {
    // no need to throw an error here. It's okay if the consent doesn't exist
    try {
      const { consent } = await this.consentClient.findByUserId(id);
      return consent.tcpaConsentGiven;
    } catch {
      this.logger.warn(
        `Could not find consent record for co-buyer party with user ID ${id}, that's okay`,
      );
      return null;
    }
  }

  /**
   * Format date for DocuSign display (MM/DD/YYYY)
   */
  private formatDate(date: Date): string {
    return new Date(date).toLocaleDateString('en-US', {
      month: '2-digit',
      day: '2-digit',
      year: 'numeric',
    });
  }

  /**
   * Build tabs for Agent role - includes broker info, agent info, dates, commission,
   * and buyer info
   *
   * These fields are assigned to the Agent role in the DocuSign template
   */
  private buildAgentTabs(
    user: User,
    agent: Agent,
    request: AgreementRequestData,
  ): SignerTabs {
    const textTabs = buildTextTabs([
      {
        label: AgentFieldLabels.brokerageName,
        value: agent.company?.name,
      },
      {
        label: AgentFieldLabels.agreementCreatedDate,
        value: this.formatDate(new Date()),
      },
      {
        label: AgentFieldLabels.agreementStartDate,
        value: this.formatDate(request.startDate),
      },
      {
        label: AgentFieldLabels.agreementEndDate,
        value: this.formatDate(request.endDate),
      },
      {
        label: AgentFieldLabels.brokerageCommissionPercent,
        value: request.commission?.toString(),
        fallback: '0',
      },
      {
        label: AgentFieldLabels.flatFeeCommission,
        value: request.commissionFee?.toString(),
        fallback: '0',
      },
      {
        label: AgentFieldLabels.commissionOtherAmount,
        value: request.commissionOtherAmount?.toString(),
        fallback: '0',
      },
      {
        label: AgentFieldLabels.brokerageLicense,
        value: agent.company?.activeLicense?.licenseNumber,
      }, // brokerageLicense

      // === Agent Info ===
      {
        label: AgentFieldLabels.agentLicense,
        value: agent.license?.licenseNumber,
      }, // user.agentLicense
      {
        label: AgentFieldLabels.agentStreetAddressLine,
        value: `${agent.offices?.[0]?.address1 ?? ''} ${agent.offices?.[0]?.address2 ?? ''}`,
      },
      {
        label: AgentFieldLabels.agentCityStateZipLine,
        value: `${agent.offices?.[0]?.city ?? ''} ${agent.offices?.[0]?.state ?? ''} ${agent.offices?.[0]?.postalCode ?? ''}`,
      },
      {
        label: AgentFieldLabels.agentEmail,
        value: user.email,
      },
      {
        label: AgentFieldLabels.agentPhone,
        value: user.phone,
      },
      {
        label: BuyerFieldLabels.buyerFullName,
        value: `${request.buyer.firstName} ${request.buyer.lastName}`,
      },
      {
        label: BuyerFieldLabels.buyerEmail,
        value: request.buyer.email,
      },
      {
        label: BuyerFieldLabels.buyerPhone,
        value: request.buyer.phone,
      },
      {
        label: BuyerFieldLabels.buyerStreetAddressLine,
        value: request.buyer.streetAddress,
      },
      {
        label: BuyerFieldLabels.buyerCityStateZipLine,
        value: request.buyer.cityStateZip,
      },
    ]);

    // building co-buyers for agent tab
    const coBuyers = request.buyer.coBuyers || [];
    coBuyers.forEach((coBuyer, index) => {
      // Co-buyer indices are 1-based (coBuyer1, coBuyer2, etc.)
      const coBuyerIndex = index + 1;
      if (coBuyerIndex <= this.numCoBuyersAllowed) {
        const coTabs: SignerTabs = this.buildCoBuyerTabs(coBuyer, coBuyerIndex);
        if (coTabs.textTabs) {
          textTabs.push(...coTabs.textTabs);
        }
      }
    });

    this.logger.info(
      `[BuildAgentTabs] Built ${textTabs.length} text tabs (including ${Math.min(coBuyers.length, this.numCoBuyersAllowed)} co-buyer(s))`,
      AgreementService.name,
    );

    return { textTabs };
  }

  /**
   * Build tabs for Buyer 1 role
   * These fields are assigned to the Buyer 1 role in the DocuSign template
   */
  private buildBuyerTabs(buyer: CreateBuyerRequest): SignerTabs {
    const textTabs = buildTextTabs([
      // Buyer contact info
      {
        label: BuyerFieldLabels.buyerEmail,
        value: buyer.email,
      },
      {
        label: BuyerFieldLabels.buyerPhone,
        value: buyer.phone,
      },

      // Buyer address
      {
        label: BuyerFieldLabels.buyerStreetAddressLine,
        value: buyer.streetAddress,
      },
      {
        label: BuyerFieldLabels.buyerCityStateZipLine,
        value: buyer.cityStateZip,
      },
      {
        label: BuyerFieldLabels.buyerFullName,
        value: `${buyer.firstName} ${buyer.lastName}`,
      },
    ]);

    this.logger.info(
      `[BuildBuyerTabs] Built ${textTabs.length} text tabs`,
      AgreementService.name,
    );

    return { textTabs };
  }

  /**
   * Build tabs for Co-Buyer role (Buyer 2-N)
   * @param coBuyer - The co-buyer data
   * @param index - The co-buyer index (1-based) for numbered field labels
   */
  private buildCoBuyerTabs(
    coBuyer: CreateCoBuyerRequest,
    index: number,
  ): SignerTabs {
    // Co-Buyer address concatenation
    const streetAddress = coBuyer.addressOne
      ? coBuyer.addressTwo
        ? `${coBuyer.addressOne}, ${coBuyer.addressTwo}`
        : coBuyer.addressOne
      : null;
    const cityStateZip =
      coBuyer.city && coBuyer.state && coBuyer.postalCode
        ? `${coBuyer.city}, ${coBuyer.state} ${coBuyer.postalCode}`
        : null;

    // Build field labels dynamically using the index
    const fullNameLabel =
      `coBuyer${index}FullName` as keyof typeof CoBuyerFieldLabels;
    const emailLabel =
      `coBuyer${index}Email` as keyof typeof CoBuyerFieldLabels;
    const phoneLabel =
      `coBuyer${index}Phone` as keyof typeof CoBuyerFieldLabels;
    const streetLabel =
      `coBuyer${index}StreetAddressLine` as keyof typeof CoBuyerFieldLabels;
    const cityStateZipLabel =
      `coBuyer${index}CityStateZipLine` as keyof typeof CoBuyerFieldLabels;

    const textTabs = buildTextTabs([
      // Co-Buyer contact info
      {
        label: CoBuyerFieldLabels[emailLabel],
        value: coBuyer.email,
      },
      {
        label: CoBuyerFieldLabels[phoneLabel],
        value: coBuyer.phone,
      },

      // Co-Buyer address
      {
        label: CoBuyerFieldLabels[streetLabel],
        value: streetAddress,
      },
      {
        label: CoBuyerFieldLabels[cityStateZipLabel],
        value: cityStateZip,
      },
      {
        label: CoBuyerFieldLabels[fullNameLabel],
        value: `${coBuyer.firstName} ${coBuyer.lastName}`,
      },
    ]);
    this.logger.info(
      `[BuildCoBuyerTabs] Built ${textTabs.length} text tabs`,
      AgreementService.name,
    );

    return { textTabs };
  }

  async submitMortgageQuestionnaire(
    hash: string,
    request: SubmitMortgageQuestionnaireRequest,
  ): Promise<SubmitMortgageQuestionnaireResponse> {
    this.logger.info(
      `[SubmitMortgageQuestionnaire] Processing submission for hash: ${hash}`,
      AgreementService.name,
    );

    const decoded = unhash(hash);
    this.logger.info(
      `[SubmitMortgageQuestionnaire] Decoded hash: "${decoded}" (length: ${decoded.length})`,
    );
    const [buyerUserId, transactionId] =
      extractBuyerUserIdAndTransaction(decoded);

    this.logger.info(
      `[SubmitMortgageQuestionnaire] Extracted buyerId: ${buyerUserId}, transactionId: ${transactionId}`,
      AgreementService.name,
    );
    const transactionResponse =
      await withMicroserviceErrorHandling<GetBrokerageTransactionResponse>(
        () => this.transactionClient.findOne(transactionId),
        `Transaction with ID ${transactionId} not found`,
        this.logger,
        AgreementService.name,
      );

    const transaction = transactionResponse.transaction;

    if (!transaction.envelopeId) {
      throw new BadRequestException(
        'Transaction has not been signed yet. Complete signing before submitting the mortgage questionnaire.',
      );
    }

    if (transaction.mortgageAddendum) {
      throw new BadRequestException(
        'Mortgage questionnaire has already been submitted for this transaction.',
      );
    }

    const willFinance = request.willFinance ?? true;

    const mortgageAddendum = {
      willFinance,
      hasExistingMortgageCompany: request.hasExistingMortgageCompany ?? null,
      interestedInLowerPayment: request.interestedInLowerPayment ?? null,
      submittedAt: new Date().toISOString(),
    };

    // Store PHM survey data in phmSurvey column
    const phmSurveyData = {
      buyerId: buyerUserId,
      hasExistingMortgageCompany: request.hasExistingMortgageCompany,
      interestedInLowerPayment: request.interestedInLowerPayment,
      willFinance: request.willFinance,
      submittedAt: new Date().toISOString(),
    };

    // Get all parties to check if all buyers have submitted
    const partiesResponse =
      await withMicroserviceErrorHandling<GetPartiesResponse>(
        () => this.partyClient.findByTransactionId(transactionId),
        `Failed to retrieve parties for transaction ${transactionId}`,
        this.logger,
        AgreementService.name,
      );

    const buyers = partiesResponse.parties.filter(
      (p) =>
        p.partyType === PartyType.BUYER || p.partyType === PartyType.COBUYER,
    );

    this.logger.info(
      `[SubmitMortgageQuestionnaire] Found ${buyers.length} buyers for transaction ${transactionId}`,
      AgreementService.name,
    );

    // Merge existing phmSurvey data with new submission
    const existingPhmSurvey = transaction.phmSurvey || {};
    const updatedPhmSurvey = {
      ...existingPhmSurvey,
      [buyerUserId]: phmSurveyData,
    };

    const anyBuyerSubmitted = Object.entries(updatedPhmSurvey).length >= 1;
    const isTransactionComplete =
      anyBuyerSubmitted && transaction.status === TransactionStatus.COMPLETED;

    this.logger.info(
      `[SubmitMortgageQuestionnaire] Buyers submitted: ${Object.entries(updatedPhmSurvey).length}/${buyers.length}, Transaction status: ${transaction.status}, Will send to PHM: ${isTransactionComplete}`,
      AgreementService.name,
    );

    // We're not setting the TransactionStatus to COMPLETED because that is done in the
    // webhook that listens for the DocuSign completion event, not here.
    await withMicroserviceErrorHandling(
      () =>
        this.transactionClient.update(transactionId, {
          mortgageAddendum,
          phmSurvey: updatedPhmSurvey,
        }),
      `Failed to update transaction ${transactionId}`,
      this.logger,
      AgreementService.name,
    );

    if (anyBuyerSubmitted) {
      this.logger.info(
        `[SubmitMortgageQuestionnaire] Some buyer submitted survey for Transaction ${transactionId}`,
        AgreementService.name,
      );
    }

    // Only send to PHM Lambda if transaction is COMPLETE (all buyers have signed and submitted)
    if (isTransactionComplete) {
      this.logger.info(
        `[SubmitMortgageQuestionnaire] Transaction is COMPLETE. Sending to PHM Lambda...`,
        AgreementService.name,
      );
      await this.phmLambdaClient.sendToPhmLambda(
        transaction,
        buyers,
        updatedPhmSurvey,
      );
    } else {
      this.logger.info(
        `[SubmitMortgageQuestionnaire] Transaction not yet COMPLETE. PHM survey data stored but not sent to Lambda.`,
        AgreementService.name,
      );
    }

    this.logger.info(
      `[SubmitMortgageQuestionnaire] Successfully submitted questionnaire for transaction ${transactionId}`,
      AgreementService.name,
    );

    return {
      message: 'Mortgage questionnaire submitted successfully',
      transactionId,
      isTransactionComplete: anyBuyerSubmitted,
    };
  }

  private async getTcpaConsentStatus(userId: string): Promise<boolean> {
    try {
      const consentResponse = await this.consentClient.findByUserId(userId);
      return consentResponse.consent?.tcpaConsentGiven ?? false;
    } catch {
      return false;
    }
  }
}
