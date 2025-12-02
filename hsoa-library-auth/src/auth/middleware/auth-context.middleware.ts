import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { AuthContextService } from '../services/auth-context.service';
import { AuthContext, User } from '@hsoa/hsoa-api-auth';

interface AuthenticatedRequest extends Request {
  user?: {
    user: User;
    userId: string;
    email: string;
    roles: string[];
  };
}

@Injectable()
export class AuthContextMiddleware implements NestMiddleware {
  use(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    const user = req.user;

    if (user) {
      const context: AuthContext = {
        user: user.user,
        userId: user.userId,
        email: user.email,
        roles: user.roles,
      };

      AuthContextService.run(context, () => {
        next();
      });
    } else {
      next();
    }
  }
}
