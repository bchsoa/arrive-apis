import { ConflictException } from '@nestjs/common';
import { User } from '@hsoa/hsoa-api-auth';
import { convertUserToAgent } from './user-to-agent.converter';

describe('convertUserToAgent', () => {
  const agentId = 'agent-party-id';

  it('should convert a user with complete profile to an agent', () => {
    const user: Partial<User> = {
      firstName: 'John',
      lastName: 'Doe',
      middleName: 'M',
      email: 'john.doe@example.com',
      phone: '555-1234',
    };

    const notes = 'Let me know if you have any questions!';
    const agent = convertUserToAgent(user as User, agentId, notes);

    expect(agent.id).toBe(agentId);
    expect(agent.firstName).toBe('John');
    expect(agent.lastName).toBe('Doe');
    expect(agent.middleName).toBe('M');
    expect(agent.email).toBe('john.doe@example.com');
    expect(agent.phone).toBe('555-1234');
    expect(agent.notes).toBe(notes);
  });

  it('should use empty string for phone when not provided', () => {
    const user: Partial<User> = {
      firstName: 'John',
      lastName: 'Doe',
      email: 'john.doe@example.com',
      phone: undefined,
    };

    const agent = convertUserToAgent(user as User, agentId);

    expect(agent.phone).toBe('');
  });

  it('should use empty string for notes when not provided', () => {
    const user: Partial<User> = {
      firstName: 'John',
      lastName: 'Doe',
      email: 'john.doe@example.com',
      phone: '555-1234',
    };

    const agent = convertUserToAgent(user as User, agentId);

    expect(agent.notes).toBe('');
  });

  it('should throw ConflictException when firstName is missing', () => {
    const user: Partial<User> = {
      firstName: undefined,
      lastName: 'Doe',
      email: 'john.doe@example.com',
    };

    expect(() => convertUserToAgent(user as User, agentId)).toThrow(
      ConflictException,
    );
    expect(() => convertUserToAgent(user as User, agentId)).toThrow(
      'Agent profile is incomplete. Please complete your profile with first and last name before creating agreements.',
    );
  });

  it('should throw ConflictException when lastName is missing', () => {
    const user: Partial<User> = {
      firstName: 'John',
      lastName: undefined,
      email: 'john.doe@example.com',
    };

    expect(() => convertUserToAgent(user as User, agentId)).toThrow(
      ConflictException,
    );
    expect(() => convertUserToAgent(user as User, agentId)).toThrow(
      'Agent profile is incomplete. Please complete your profile with first and last name before creating agreements.',
    );
  });

  it('should throw ConflictException when both firstName and lastName are missing', () => {
    const user: Partial<User> = {
      firstName: undefined,
      lastName: undefined,
      email: 'john.doe@example.com',
    };

    expect(() => convertUserToAgent(user as User, agentId)).toThrow(
      ConflictException,
    );
  });

  it('should throw ConflictException when firstName is empty string', () => {
    const user: Partial<User> = {
      firstName: '',
      lastName: 'Doe',
      email: 'john.doe@example.com',
    };

    expect(() => convertUserToAgent(user as User, agentId)).toThrow(
      ConflictException,
    );
  });

  it('should throw ConflictException when lastName is empty string', () => {
    const user: Partial<User> = {
      firstName: 'John',
      lastName: '',
      email: 'john.doe@example.com',
    };

    expect(() => convertUserToAgent(user as User, agentId)).toThrow(
      ConflictException,
    );
  });
});
