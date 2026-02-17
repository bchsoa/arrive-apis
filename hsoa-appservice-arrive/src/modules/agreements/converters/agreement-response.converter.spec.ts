import { Party, PartyType } from '@hsoa/hsoa-api-brokerage';
import { BrokerageTransaction } from '@hsoa/hsoa-api-brokerage';
import { Document } from '@hsoa/hsoa-api-documents';
import { AgreementResponseConverter } from './agreement-response.converter';

describe('AgreementResponseConverter', () => {
  const converter = new AgreementResponseConverter();

  const createMockParty = (overrides: Partial<Party> = {}): Party =>
    ({
      id: 'party-1',
      userId: 'user-1',
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'jane.smith@example.com',
      phone: '555-5678',
      address1: '123 Main St',
      address2: 'Apt 4',
      city: 'Portland',
      state: 'Oregon',
      postalCode: '97201',
      partyType: PartyType.BUYER,
      createdBy: 'system',
      createdAt: new Date(),
      updatedAt: new Date(),
      deleted: false,
      ...overrides,
    }) as Party;

  const createMockTransaction = (
    overrides: Partial<BrokerageTransaction> = {},
  ): BrokerageTransaction =>
    ({
      id: 'transaction-1',
      brokerageTransactionAgreements: [],
      brokerageTransactionDocuments: [],
      ...overrides,
    }) as BrokerageTransaction;

  const mockBuyerParty = createMockParty({
    id: 'buyer-party-1',
    userId: 'buyer-user-1',
    partyType: PartyType.BUYER,
  });
  const mockAgentParty = createMockParty({
    id: 'agent-party-1',
    userId: 'agent-user-1',
    firstName: 'Agent',
    lastName: 'Smith',
    partyType: PartyType.BUYER_AGENT,
  });

  it('should convert transaction to agreement response with buyer signedAt', () => {
    const transaction = createMockTransaction();
    const documents: Document[] = [];
    const buyerSignedAt = new Date('2025-01-16T12:33:00.000Z');

    const response = converter.convertTransactionToAgreementResponse(
      transaction,
      mockAgentParty,
      mockBuyerParty,
      [],
      documents,
      buyerSignedAt,
    );

    expect(response.transactionId).toBe('transaction-1');
    expect(response.buyer.id).toBe('buyer-party-1');
    expect(response.buyer.signedAt).toBe(buyerSignedAt);
  });

  it('should leave buyer signedAt undefined when not provided', () => {
    const transaction = createMockTransaction();
    const documents: Document[] = [];

    const response = converter.convertTransactionToAgreementResponse(
      transaction,
      mockAgentParty,
      mockBuyerParty,
      [],
      documents,
    );

    expect(response.buyer.signedAt).toBeUndefined();
  });

  it('should convert co-buyers with their signedAt timestamps', () => {
    const transaction = createMockTransaction();
    const documents: Document[] = [];
    const coBuyer1SignedAt = new Date('2025-01-16T13:00:00.000Z');
    const coBuyer2SignedAt = new Date('2025-01-16T14:00:00.000Z');

    const coBuyerParties = [
      {
        coBuyer: createMockParty({
          id: 'cobuyer-party-1',
          userId: 'cobuyer-user-1',
          firstName: 'CoBuyer1',
          partyType: PartyType.COBUYER,
        }),
        signedAt: coBuyer1SignedAt,
        tcpaConsentGiven: false,
      },
      {
        coBuyer: createMockParty({
          id: 'cobuyer-party-2',
          userId: 'cobuyer-user-2',
          firstName: 'CoBuyer2',
          partyType: PartyType.COBUYER,
        }),
        signedAt: coBuyer2SignedAt,
        tcpaConsentGiven: true,
      },
    ];

    const response = converter.convertTransactionToAgreementResponse(
      transaction,
      mockAgentParty,
      mockBuyerParty,
      coBuyerParties,
      documents,
    );

    expect(response.buyer.coBuyers).toHaveLength(2);
    expect(response.buyer.coBuyers[0].id).toBe('cobuyer-party-1');
    expect(response.buyer.coBuyers[0].signedAt).toBe(coBuyer1SignedAt);
    expect(response.buyer.coBuyers[0].tcpaConsentGiven).toBe(false);
    expect(response.buyer.coBuyers[1].id).toBe('cobuyer-party-2');
    expect(response.buyer.coBuyers[1].signedAt).toBe(coBuyer2SignedAt);
    expect(response.buyer.coBuyers[1].tcpaConsentGiven).toBe(true);
  });

  it('should handle co-buyers without signedAt', () => {
    const transaction = createMockTransaction();
    const documents: Document[] = [];

    const coBuyerParties = [
      {
        coBuyer: createMockParty({
          id: 'cobuyer-party-1',
          userId: 'cobuyer-user-1',
          firstName: 'CoBuyer1',
          partyType: PartyType.COBUYER,
        }),
        signedAt: undefined,
        tcpaConsentGiven: false,
      },
    ];

    const response = converter.convertTransactionToAgreementResponse(
      transaction,
      mockAgentParty,
      mockBuyerParty,
      coBuyerParties,
      documents,
    );

    expect(response.buyer.coBuyers).toHaveLength(1);
    expect(response.buyer.coBuyers[0].signedAt).toBeUndefined();
  });

  it('should handle mixed signed and unsigned co-buyers', () => {
    const transaction = createMockTransaction();
    const documents: Document[] = [];
    const coBuyer1SignedAt = new Date('2025-01-16T13:00:00.000Z');
    const buyerSignedAt = new Date('2025-01-16T12:00:00.000Z');

    const coBuyerParties = [
      {
        coBuyer: createMockParty({
          id: 'cobuyer-party-1',
          userId: 'cobuyer-user-1',
          firstName: 'CoBuyer1',
          partyType: PartyType.COBUYER,
        }),
        signedAt: coBuyer1SignedAt,
        tcpaConsentGiven: true,
      },
      {
        coBuyer: createMockParty({
          id: 'cobuyer-party-2',
          userId: 'cobuyer-user-2',
          firstName: 'CoBuyer2',
          partyType: PartyType.COBUYER,
        }),
        signedAt: undefined,
        tcpaConsentGiven: false,
      },
    ];

    const response = converter.convertTransactionToAgreementResponse(
      transaction,
      mockAgentParty,
      mockBuyerParty,
      coBuyerParties,
      documents,
      buyerSignedAt,
    );

    expect(response.buyer.signedAt).toBe(buyerSignedAt);
    expect(response.buyer.coBuyers[0].signedAt).toBe(coBuyer1SignedAt);
    expect(response.buyer.coBuyers[1].signedAt).toBeUndefined();
  });

  it('should extract agent notes from agreement data', () => {
    const transaction = createMockTransaction({
      brokerageTransactionAgreements: [
        {
          id: 'agreement-1',
          data: JSON.stringify({ agentToBuyerNotes: 'Test notes' }),
        },
      ] as BrokerageTransaction['brokerageTransactionAgreements'],
    });
    const documents: Document[] = [];

    const response = converter.convertTransactionToAgreementResponse(
      transaction,
      mockAgentParty,
      mockBuyerParty,
      [],
      documents,
    );

    expect(response.agent.notes).toBe('Test notes');
  });

  it('should map document page counts correctly', () => {
    const transaction = createMockTransaction({
      brokerageTransactionDocuments: [
        { id: 'tx-doc-1', documentId: 'doc-1' },
        { id: 'tx-doc-2', documentId: 'doc-2' },
      ] as BrokerageTransaction['brokerageTransactionDocuments'],
    });
    const documents: Document[] = [
      { id: 'doc-1', documentPages: 5 } as Document,
      { id: 'doc-2', documentPages: 10 } as Document,
    ];

    const response = converter.convertTransactionToAgreementResponse(
      transaction,
      mockAgentParty,
      mockBuyerParty,
      [],
      documents,
    );

    expect(response.documents).toHaveLength(2);
    expect(response.documents[0].pageCount).toBe(5);
    expect(response.documents[1].pageCount).toBe(10);
  });

  it('should set buyer tcpaConsentGiven correctly', () => {
    const transaction = createMockTransaction();
    const documents: Document[] = [];

    const response = converter.convertTransactionToAgreementResponse(
      transaction,
      mockAgentParty,
      mockBuyerParty,
      [],
      documents,
      undefined,
      true, // buyerTcpaConsentGiven
    );

    expect(response.buyer.tcpaConsentGiven).toBe(true);
  });

  it('should default buyer tcpaConsentGiven to false when not provided', () => {
    const transaction = createMockTransaction();
    const documents: Document[] = [];

    const response = converter.convertTransactionToAgreementResponse(
      transaction,
      mockAgentParty,
      mockBuyerParty,
      [],
      documents,
    );

    expect(response.buyer.tcpaConsentGiven).toBe(false);
  });

  it('should map buyer party fields correctly', () => {
    const transaction = createMockTransaction();
    const documents: Document[] = [];

    const response = converter.convertTransactionToAgreementResponse(
      transaction,
      mockAgentParty,
      mockBuyerParty,
      [],
      documents,
    );

    expect(response.buyer.firstName).toBe('Jane');
    expect(response.buyer.lastName).toBe('Smith');
    expect(response.buyer.email).toBe('jane.smith@example.com');
    expect(response.buyer.phone).toBe('555-5678');
    expect(response.buyer.addressOne).toBe('123 Main St');
    expect(response.buyer.addressTwo).toBe('Apt 4');
    expect(response.buyer.city).toBe('Portland');
    expect(response.buyer.state).toBe('Oregon');
    expect(response.buyer.postalCode).toBe('97201');
  });

  it('should map agent party fields correctly', () => {
    const transaction = createMockTransaction();
    const documents: Document[] = [];

    const response = converter.convertTransactionToAgreementResponse(
      transaction,
      mockAgentParty,
      mockBuyerParty,
      [],
      documents,
    );

    expect(response.agent.id).toBe('agent-party-1');
    expect(response.agent.firstName).toBe('Agent');
    expect(response.agent.lastName).toBe('Smith');
    expect(response.agent.email).toBe('jane.smith@example.com');
    expect(response.agent.phone).toBe('555-5678');
  });
});
