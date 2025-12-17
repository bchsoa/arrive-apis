import { User } from './user.model';

export class AuthContext {
  user: User;
  sub: string; // Cognito sub (user identifier from JWT)
  email: string;
  roles: string[];
}
