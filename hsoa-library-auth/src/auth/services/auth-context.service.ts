import { AsyncLocalStorage } from 'node:async_hooks';
import { Injectable } from '@nestjs/common';
import { User, AuthContext } from '@hsoa/hsoa-api-auth';

@Injectable()
export class AuthContextService {
  private static asyncLocalStorage = new AsyncLocalStorage<AuthContext>();

  static getContext(): AuthContext | undefined {
    return this.asyncLocalStorage.getStore();
  }

  static run<T>(context: AuthContext, callback: () => T): T {
    return this.asyncLocalStorage.run(context, callback);
  }

  getUser(): User | undefined {
    return AuthContextService.getContext()?.user;
  }

  getUserId(): string | undefined {
    return AuthContextService.getContext()?.userId;
  }

  getEmail(): string | undefined {
    return AuthContextService.getContext()?.email;
  }

  getRoles(): string[] {
    return AuthContextService.getContext()?.roles || [];
  }
}
