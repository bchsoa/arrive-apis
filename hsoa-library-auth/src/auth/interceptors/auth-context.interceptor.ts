import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { AuthContextService } from '../services/auth-context.service';
import { AuthContext, User } from '@hsoa/hsoa-api-auth';

interface AuthenticatedRequest {
  user?: {
    user: User;
    userId: string;
    email: string;
    roles: string[];
  };
}

@Injectable()
export class AuthContextInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;

    // If user exists, run the handler within the auth context
    if (user) {
      const authContext: AuthContext = {
        user: user.user,
        sub: user.userId, // userId from JWT strategy contains the Cognito sub
        email: user.email,
        roles: user.roles,
      };

      // Run the rest of the request handling within the async context
      return new Observable((subscriber) => {
        AuthContextService.run(authContext, () => {
          next.handle().subscribe({
            next: (value) => subscriber.next(value),
            error: (err) => subscriber.error(err),
            complete: () => subscriber.complete(),
          });
        });
      });
    }

    // If no user, just continue without setting context
    return next.handle();
  }
}
