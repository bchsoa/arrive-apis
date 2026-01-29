import { User, UserProfile } from '@hsoa/hsoa-api-auth';
import { BrokerageTransaction } from '@hsoa/hsoa-api-brokerage';
import { Document } from '@hsoa/hsoa-api-documents';
import { convertToAgreementResponse } from './agreement-response.converter';

describe('convertToAgreementResponse', () => {
  const createMockProfile = (
    overrides: Partial<UserProfile> = {},
  ): UserProfile =>
    ({
      id: 'profile-1',
      address1: '123 Main St',
      address2: 'Apt 4',
      city: 'Portland',
      state: 'Oregon',
      postalCode: '97201',
      createdBy: 'system',
      createdAt: new Date(),
      updatedAt: new Date(),
      ...overrides,
    }) as UserProfile;

  const createMockUser = (overrides: Partial<User> = {}): User =>
    ({
      id: 'user-1',
      firstName: 'Jane',
      lastName: 'Smith',
      middleName: 'M',
      email: 'jane.smith@example.com',
      phone: '555-5678',
      profile: createMockProfile(),
      ...overrides,
    }) as User;

  const createMockTransaction = (
    overrides: Partial<BrokerageTransaction> = {},
  ): BrokerageTransaction =>
    ({
      id: 'transaction-1',
      brokerageTransactionAgreements: [],
      brokerageTransactionDocuments: [],
      ...overrides,
    }) as BrokerageTransaction;

  const mockBuyerUser = createMockUser({ id: 'buyer-user-1' });
  const mockAgentUser = createMockUser({
    id: 'agent-user-1',
    firstName: 'Agent',
    lastName: 'Smith',
  });
  const buyerId = 'buyer-party-1';
  const agentId = 'agent-party-1';

  it('should convert transaction to agreement response with buyer signedAt', () => {
    const transaction = createMockTransaction();
    const documents: Document[] = [];
    const buyerSignedAt = new Date('2025-01-16T12:33:00.000Z');

    const response = convertToAgreementResponse(
      transaction,
      mockBuyerUser,
      buyerId,
      mockAgentUser,
      agentId,
      documents,
      [],
      buyerSignedAt,
    );

    expect(response.transactionId).toBe('transaction-1');
    expect(response.buyer.id).toBe(buyerId);
    expect(response.buyer.signedAt).toBe(buyerSignedAt);
  });

  it('should leave buyer signedAt undefined when not provided', () => {
    const transaction = createMockTransaction();
    const documents: Document[] = [];

    const response = convertToAgreementResponse(
      transaction,
      mockBuyerUser,
      buyerId,
      mockAgentUser,
      agentId,
      documents,
    );

    expect(response.buyer.signedAt).toBeUndefined();
  });

  it('should convert co-buyers with their signedAt timestamps', () => {
    const transaction = createMockTransaction();
    const documents: Document[] = [];
    const coBuyer1SignedAt = new Date('2025-01-16T13:00:00.000Z');
    const coBuyer2SignedAt = new Date('2025-01-16T14:00:00.000Z');

    const coBuyerUsers = [
      {
        user: createMockUser({ id: 'cobuyer-user-1', firstName: 'CoBuyer1' }),
        userId: 'cobuyer-party-1',
        signedAt: coBuyer1SignedAt,
      },
      {
        user: createMockUser({ id: 'cobuyer-user-2', firstName: 'CoBuyer2' }),
        userId: 'cobuyer-party-2',
        signedAt: coBuyer2SignedAt,
      },
    ];

    const response = convertToAgreementResponse(
      transaction,
      mockBuyerUser,
      buyerId,
      mockAgentUser,
      agentId,
      documents,
      coBuyerUsers,
    );

    expect(response.buyer.coBuyers).toHaveLength(2);
    expect(response.buyer.coBuyers[0].id).toBe('cobuyer-party-1');
    expect(response.buyer.coBuyers[0].signedAt).toBe(coBuyer1SignedAt);
    expect(response.buyer.coBuyers[1].id).toBe('cobuyer-party-2');
    expect(response.buyer.coBuyers[1].signedAt).toBe(coBuyer2SignedAt);
  });

  it('should handle co-buyers without signedAt', () => {
    const transaction = createMockTransaction();
    const documents: Document[] = [];

    const coBuyerUsers = [
      {
        user: createMockUser({ id: 'cobuyer-user-1', firstName: 'CoBuyer1' }),
        userId: 'cobuyer-party-1',
        signedAt: undefined,
      },
    ];

    const response = convertToAgreementResponse(
      transaction,
      mockBuyerUser,
      buyerId,
      mockAgentUser,
      agentId,
      documents,
      coBuyerUsers,
    );

    expect(response.buyer.coBuyers).toHaveLength(1);
    expect(response.buyer.coBuyers[0].signedAt).toBeUndefined();
  });

  it('should handle mixed signed and unsigned co-buyers', () => {
    const transaction = createMockTransaction();
    const documents: Document[] = [];
    const coBuyer1SignedAt = new Date('2025-01-16T13:00:00.000Z');
    const buyerSignedAt = new Date('2025-01-16T12:00:00.000Z');

    const coBuyerUsers = [
      {
        user: createMockUser({ id: 'cobuyer-user-1', firstName: 'CoBuyer1' }),
        userId: 'cobuyer-party-1',
        signedAt: coBuyer1SignedAt,
      },
      {
        user: createMockUser({ id: 'cobuyer-user-2', firstName: 'CoBuyer2' }),
        userId: 'cobuyer-party-2',
        signedAt: undefined,
      },
    ];

    const response = convertToAgreementResponse(
      transaction,
      mockBuyerUser,
      buyerId,
      mockAgentUser,
      agentId,
      documents,
      coBuyerUsers,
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

    const response = convertToAgreementResponse(
      transaction,
      mockBuyerUser,
      buyerId,
      mockAgentUser,
      agentId,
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

    const response = convertToAgreementResponse(
      transaction,
      mockBuyerUser,
      buyerId,
      mockAgentUser,
      agentId,
      documents,
    );

    expect(response.documents).toHaveLength(2);
    expect(response.documents[0].pageCount).toBe(5);
    expect(response.documents[1].pageCount).toBe(10);
  });
});
