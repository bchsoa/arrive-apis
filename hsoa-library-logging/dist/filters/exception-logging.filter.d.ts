import { ExceptionFilter, ArgumentsHost } from '@nestjs/common';
import { Logger } from 'winston';
export declare class ExceptionLoggingFilter implements ExceptionFilter {
    private logger;
    constructor(logger: Logger);
    catch(exception: unknown, host: ArgumentsHost): void;
}
