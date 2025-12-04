import { User } from './user.model';

export class AuthContext {
  user: User;
  userId: string;
  email: string;
  roles: string[];
}
