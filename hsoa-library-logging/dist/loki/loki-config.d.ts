import LokiTransport from 'winston-loki';
export interface LokiConfigOptions {
    appName: string;
    logLevel: string;
}
export declare const createLokiTransport: (options: LokiConfigOptions) => LokiTransport | null;
