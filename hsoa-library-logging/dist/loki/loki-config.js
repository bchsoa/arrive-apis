"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createLokiTransport = void 0;
const winston_loki_1 = __importDefault(require("winston-loki"));
const winston_1 = require("winston");
const createLokiTransport = (options) => {
    const lokiHost = process.env.LOKI_HOST || 'http://localhost:3100';
    const lokiBasicAuth = process.env.LOKI_USERNAME + ':' + process.env.LOKI_PASSWORD;
    if (!lokiHost ||
        lokiHost.length === 0 ||
        !lokiBasicAuth ||
        lokiBasicAuth.length === 0) {
        return null;
    }
    return new winston_loki_1.default({
        host: lokiHost,
        headers: undefined,
        basicAuth: lokiBasicAuth,
        labels: { app: options.appName },
        json: true,
        level: options.logLevel,
        replaceTimestamp: true,
        format: winston_1.format.combine(winston_1.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }), winston_1.format.json()),
        onConnectionError: (err) => {
            console.error('Loki connection error:', err);
        },
    });
};
exports.createLokiTransport = createLokiTransport;
//# sourceMappingURL=loki-config.js.map