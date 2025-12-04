"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ExceptionLoggingFilter = void 0;
const common_1 = require("@nestjs/common");
const winston_1 = require("winston");
let ExceptionLoggingFilter = class ExceptionLoggingFilter {
    logger;
    constructor(logger) {
        this.logger = logger;
    }
    catch(exception, host) {
        const ctx = host.switchToHttp();
        const response = ctx.getResponse();
        const status = exception instanceof common_1.HttpException
            ? exception.getStatus()
            : common_1.HttpStatus.INTERNAL_SERVER_ERROR;
        this.logger.error('Unhandled exception caught by ExceptionLoggingFilter', {
            status,
            message: exception instanceof Error ? exception.message : String(exception),
            stack: exception instanceof Error ? exception.stack : undefined,
        });
        response.status(status).json({
            statusCode: status,
            timestamp: new Date().toISOString(),
            message: 'Internal server error',
        });
    }
};
exports.ExceptionLoggingFilter = ExceptionLoggingFilter;
exports.ExceptionLoggingFilter = ExceptionLoggingFilter = __decorate([
    (0, common_1.Catch)(),
    __metadata("design:paramtypes", [winston_1.Logger])
], ExceptionLoggingFilter);
//# sourceMappingURL=exception-logging.filter.js.map