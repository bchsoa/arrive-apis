import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  HttpException,
  HttpStatus,
  Req,
} from '@nestjs/common';
import { TestService } from './test.service';
import type { RequestWithCorrelationId } from '../../src/types/express-request';

export class CreateUserDto {
  name!: string;
  email!: string;
  ssn?: string;
  creditCard?: string;
  phone?: string;
}

@Controller()
export class TestController {
  constructor(private readonly testService: TestService) {}

  @Get('/health')
  health() {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }

  @Get('/correlation-id')
  getCorrelationId(@Req() req: RequestWithCorrelationId) {
    return {
      correlationId: req.correlationId,
      message: 'Correlation ID retrieved',
    };
  }

  @Post('/users')
  createUser(@Body() createUserDto: CreateUserDto) {
    return this.testService.createUser(createUserDto);
  }

  @Get('/users/:id')
  getUser(@Param('id') id: string) {
    return this.testService.getUser(id);
  }

  @Get('/error')
  throwError() {
    throw new HttpException('Test error', HttpStatus.INTERNAL_SERVER_ERROR);
  }

  @Get('/validation-error')
  throwValidationError() {
    throw new HttpException(
      {
        message: 'Validation failed',
        errors: {
          ssn: '123-45-6789',
          email: 'invalid@example.com',
          creditCard: '4532-1111-2222-3333',
        },
      },
      HttpStatus.BAD_REQUEST,
    );
  }

  @Get('/circular-reference')
  circularReference() {
    const obj: Record<string, unknown> = { name: 'test' };
    obj.self = obj;
    throw new HttpException(
      obj as Record<string, any>,
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }

  @Post('/sensitive-data')
  postSensitiveData(@Body() data: Record<string, unknown>) {
    return {
      received: true,
      dataKeys: Object.keys(data),
    };
  }
}
