import { User, UserProfile } from '@hsoa/hsoa-api-auth';
import { convertUserToBuyer } from './user-to-buyer.converter';

describe('convertUserToBuyer', () => {
  const buyerId = 'buyer-party-id';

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

  it('should convert a user with complete profile to a buyer', () => {
    const user: Partial<User> = {
      id: 'user-1',
      firstName: 'Jane',
      lastName: 'Smith',
      middleName: 'M',
      email: 'jane.smith@example.com',
      phone: '555-5678',
      profile: createMockProfile(),
    };

    const buyer = convertUserToBuyer(user as User, buyerId);

    expect(buyer.id).toBe(buyerId);
    expect(buyer.firstName).toBe('Jane');
    expect(buyer.lastName).toBe('Smith');
    expect(buyer.middleName).toBe('M');
    expect(buyer.email).toBe('jane.smith@example.com');
    expect(buyer.phone).toBe('555-5678');
    expect(buyer.addressOne).toBe('123 Main St');
    expect(buyer.addressTwo).toBe('Apt 4');
    expect(buyer.city).toBe('Portland');
    expect(buyer.state).toBe('Oregon');
    expect(buyer.postalCode).toBe('97201');
    expect(buyer.coBuyers).toEqual([]);
    expect(buyer.signedAt).toBeUndefined();
  });

  it('should set signedAt when provided', () => {
    const user: Partial<User> = {
      id: 'user-1',
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'jane.smith@example.com',
      phone: '555-5678',
    };
    const signedAt = new Date('2025-01-16T12:33:00.000Z');

    const buyer = convertUserToBuyer(user as User, buyerId, signedAt);

    expect(buyer.signedAt).toBe(signedAt);
  });

  it('should leave signedAt undefined when not provided', () => {
    const user: Partial<User> = {
      id: 'user-1',
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'jane.smith@example.com',
      phone: '555-5678',
    };

    const buyer = convertUserToBuyer(user as User, buyerId);

    expect(buyer.signedAt).toBeUndefined();
  });

  it('should use empty string for phone when not provided', () => {
    const user: Partial<User> = {
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'jane.smith@example.com',
      phone: undefined,
    };

    const buyer = convertUserToBuyer(user as User, buyerId);

    expect(buyer.phone).toBe('');
  });

  it('should use empty string for firstName when not provided', () => {
    const user: Partial<User> = {
      firstName: undefined,
      lastName: 'Smith',
      email: 'jane.smith@example.com',
    };

    const buyer = convertUserToBuyer(user as User, buyerId);

    expect(buyer.firstName).toBe('');
  });

  it('should use empty string for lastName when not provided', () => {
    const user: Partial<User> = {
      firstName: 'Jane',
      lastName: undefined,
      email: 'jane.smith@example.com',
    };

    const buyer = convertUserToBuyer(user as User, buyerId);

    expect(buyer.lastName).toBe('');
  });

  it('should handle user without profile', () => {
    const user: Partial<User> = {
      id: 'user-1',
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'jane.smith@example.com',
      phone: '555-5678',
      profile: undefined,
    };

    const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

    const buyer = convertUserToBuyer(user as User, buyerId);

    expect(buyer.addressOne).toBeUndefined();
    expect(buyer.addressTwo).toBeUndefined();
    expect(buyer.city).toBeUndefined();
    expect(buyer.state).toBeUndefined();
    expect(buyer.postalCode).toBeUndefined();
    expect(consoleSpy).toHaveBeenCalledWith(
      'No profile found for user:',
      'user-1',
    );

    consoleSpy.mockRestore();
  });

  it('should initialize coBuyers as empty array', () => {
    const user: Partial<User> = {
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'jane.smith@example.com',
    };

    const buyer = convertUserToBuyer(user as User, buyerId);

    expect(buyer.coBuyers).toEqual([]);
    expect(Array.isArray(buyer.coBuyers)).toBe(true);
  });
});
