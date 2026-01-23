import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { LOGGER_INJECTION_TOKEN } from '../../src/providers/logger.provider';
import { Logger } from 'winston';

@Injectable()
export class TestService {
  constructor(
    @Inject(LOGGER_INJECTION_TOKEN) private readonly logger: Logger,
  ) {}

  createUser(userData: { name: string; email: string }) {
    this.logger.info('Creating user', { userData });
    return {
      id: '123',
      name: userData.name,
      email: userData.email,
      createdAt: new Date().toISOString(),
    };
  }

  getUser(id: string) {
    this.logger.info('Fetching user', { userId: id });

    if (id === 'not-found') {
      throw new NotFoundException(`User ${id} not found`);
    }

    return {
      id,
      name: 'Test User',
      email: 'test@example.com',
      ssn: '123-45-6789',
    };
  }
}
