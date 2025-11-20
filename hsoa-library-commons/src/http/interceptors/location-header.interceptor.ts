import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Response } from 'express';

@Injectable()
export class LocationHeaderInterceptor implements NestInterceptor {
  constructor(private readonly baseUrl: string) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    return next.handle().pipe(
      map((data) => {
        if (data && data.id) {
          const response = context.switchToHttp().getResponse<Response>();
          const location = `${this.baseUrl}/${data.id}`;
          response.header('Location', location);
          return undefined;
        }
        return data;
      }),
    );
  }
}
