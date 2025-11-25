import { Injectable, ExecutionContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtAuthGuard } from '@hsoa/hsoa-library-commons';

/**
 * Conditional JWT Auth Guard
 *
 * This guard wraps the JwtAuthGuard and makes it optional based on
 * the DISABLE_AUTH environment variable.
 *
 * When DISABLE_AUTH=true, the guard is bypassed and requests are allowed through.
 * When DISABLE_AUTH=false or unset, normal JWT authentication is enforced.
 */
@Injectable()
export class OptionalJwtAuthGuard extends JwtAuthGuard {
  constructor(private configService: ConfigService) {
    super();
  }

  canActivate(context: ExecutionContext) {
    const authDisabled =
      this.configService.get<string>('DISABLE_AUTH') === 'true';

    if (authDisabled) {
      // Auth is disabled, allow all requests
      return true;
    }

    // Auth is enabled, use normal JWT validation
    return super.canActivate(context);
  }
}
