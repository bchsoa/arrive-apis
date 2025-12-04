"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LoggerFactory = void 0;
const winston_1 = require("winston");
const nest_winston_1 = require("nest-winston");
const loki_config_1 = require("../loki/loki-config");
const LoggerFactory = (appName, logLevel) => {
    const isProduction = process.env.NODE_ENV === 'production';
    const allTransports = [];
    if (isProduction) {
        const lokiTransport = (0, loki_config_1.createLokiTransport)({ appName, logLevel });
        if (lokiTransport) {
            allTransports.push(lokiTransport);
        }
    }
    else {
        allTransports.push(new winston_1.transports.Console({
            level: 'debug',
            format: winston_1.format.combine(winston_1.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }), winston_1.format.colorize(), nest_winston_1.utilities.format.nestLike(appName, {
                colors: true,
                prettyPrint: true,
            })),
        }));
    }
    return new winston_1.Logger({
        level: process.env.LOG_LEVEL || 'info',
        transports: allTransports,
        exitOnError: false,
        exceptionHandlers: isProduction
            ? [new winston_1.transports.File({ filename: 'logs/exceptions.log' })]
            : [],
    });
};
exports.LoggerFactory = LoggerFactory;
exports.default = exports.LoggerFactory;
//# sourceMappingURL=logger.factory.js.map