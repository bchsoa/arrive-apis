import { AsyncLocalStorage } from 'node:async_hooks';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { User, AuthContext } from '@hsoa/hsoa-api-auth';

@Injectable()
export class AuthContextService {
  private static asyncLocalStorage = new AsyncLocalStorage<AuthContext>();

  /**
   * Gets the current authentication context from async local storage.
   * @returns {AuthContext | undefined} The authentication context or undefined if not set
   */
  static getContext(): AuthContext | undefined {
    return this.asyncLocalStorage.getStore();
  }

  /**
   * Runs a callback within a new authentication context.
   * @param {AuthContext} context The authentication context to set
   * @param {() => T} callback The callback to execute with the context
   * @returns {T} The result of the callback
   */
  static run<T>(context: AuthContext, callback: () => T): T {
    return this.asyncLocalStorage.run(context, callback);
  }

  /**
   * Gets the authenticated user from the context.
   * Returns undefined if user is not in the context.
   * @returns {User | undefined} The authenticated user or undefined
   */
  getUser(): User | undefined {
    return AuthContextService.getContext()?.user;
  }

  /**
   * Gets the Cognito sub (subject identifier) from the context.
   * Returns undefined if sub is not in the context.
   * @returns {string | undefined} The Cognito sub or undefined
   */
  getSub(): string | undefined {
    return AuthContextService.getContext()?.sub;
  }

  /**
   * Gets the user's email from the context.
   * Returns undefined if email is not in the context.
   * @returns {string | undefined} The user's email or undefined
   */
  getEmail(): string | undefined {
    return AuthContextService.getContext()?.email;
  }

  /**
   * Gets the user's roles from the context.
   * Returns an empty array if roles are not in the context.
   * @returns {string[]} The user's roles or empty array
   */
  getRoles(): string[] {
    return AuthContextService.getContext()?.roles || [];
  }

  /**
   * Gets the authenticated user from the context.
   * Throws UnauthorizedException if user is not found.
   * @throws {UnauthorizedException} When user is not in the authentication context
   * @returns {User} The authenticated user
   */
  requireUser(): User {
    const user = this.getUser();
    if (!user) {
      throw new UnauthorizedException(
        'User not found in authentication context',
      );
    }
    return user;
  }

  /**
   * Gets the user ID from the context.
   * Throws UnauthorizedException if user ID is not found.
   * @throws {UnauthorizedException} When user ID is not in the authentication context
   * @returns {string} The user ID (database UUID)
   */
  requireUserId(): string {
    const user = this.requireUser();
    return user.id;
  }

  /**
   * Gets the Cognito sub (subject identifier) from the context.
   * Throws UnauthorizedException if sub is not found.
   * @throws {UnauthorizedException} When sub is not in the authentication context
   * @returns {string} The Cognito sub
   */
  requireSub(): string {
    const sub = this.getSub();
    if (!sub) {
      throw new UnauthorizedException(
        'Subject (sub) not found in authentication context',
      );
    }
    return sub;
  }

  /**
   * Gets the user's email from the context.
   * Throws UnauthorizedException if email is not found.
   * @throws {UnauthorizedException} When email is not in the authentication context
   * @returns {string} The user's email
   */
  requireEmail(): string {
    const email = this.getEmail();
    if (!email) {
      throw new UnauthorizedException(
        'Email not found in authentication context',
      );
    }
    return email;
  }
}
