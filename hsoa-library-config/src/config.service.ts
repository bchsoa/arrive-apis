import defaultConfig from './environments/default';

type ServiceName = keyof typeof defaultConfig.services;

export class ConfigService {
  private readonly config = defaultConfig;

  getServiceUrl(name: ServiceName): string {
    return this.config.services[name].url;
  }

  getServicePort(name: ServiceName): number {
    return this.config.services[name].port;
  }

  getCurrentServicePort(current: ServiceName): number {
    return this.getServicePort(current);
  }

  get<T>(path: string): T | undefined {
    /* eslint-disable @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-member-access */
    return path
      .split('.')
      .reduce((obj: any, key) => obj?.[key], this.config) as T;
    /* eslint-enable @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-member-access */
  }
}
