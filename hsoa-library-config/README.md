# hosa-library-config

## Table of Contents

1. [Adding Environment Config](#adding-environmental-config)
2. [Lazy Loading](#lazy-loading)

## Adding Environmental Config

When adding configuration variables it is beneficial to utilize hsoa-library-config. This short guide demonstrates adding the following variables:

```
SMS_PROVIDER
TWILIO_ACCOUNT_SID
TWILIO_AUTH_TOKEN
TWILIO_SMS_FROM
```

### Edit `.env` and `.env.template`

Adding the appropriate values to the respective `.env` files as well as add the parameter names and any important instructions to the respective `.env.template` files.

In this case the only service needing these variables is hsoa-microservice-messaging.

```
# hsoa-microservice-messaging/.env

# ----- SMS Config -----
SMS_PROVIDER='twilio'
TWILIO_ACCOUNT_SID=<value>
TWILIO_AUTH_TOKEN=<value>
TWILIO_SMS_FROM=<value>
```

```
# hsoa-microservice-messaging/.env.template

# ----- SMS Config -----
SMS_PROVIDER='twilio'
TWILIO_ACCOUNT_SID
TWILIO_AUTH_TOKEN
TWILIO_SMS_FROM
```

### Add to appropriate deployment files

Work with DevOps to ensure the values are added to the deployment files.

### Add parameters to `turbo.json`

```json
{
  "$schema": "https://turbo.build/schema.json",
  "tasks": {
    "build": {
      ...
      "env": [
        "SMS_PROVIDER",
        "TWILIO_ACCOUNT_SID",
        "TWILIO_AUTH_TOKEN",
        "TWILIO_SMS_FROM"
      ]
      ...
    },
    ...
}
```

### Create config for configuration domain

In this case the configuration domain is SMS. If the configuration doesn’t need to extensible based on provider then you can skip the provider config and name the file something more specific.

```ts
// hsoa-library-config/src/schemas/sms.config.ts
import { IsEnum, IsString } from 'class-validator';
import { ConfigSchema, EnvVar } from './config-schema';
import { IsValue } from '@hsoa/hsoa-library-commons';

/**
 * SMS provider types
 */
export enum SMSProvider {
  TWILIO = 'twilio',
}

/**
 * Base SMS configuration
 */
export class SMSConfig extends ConfigSchema {
  @IsEnum(SMSProvider)
  @EnvVar('SMS_PROVIDER', SMSProvider.TWILIO)
  provider: SMSProvider;
}

/**
 * Twilio configuration
 */
export class TwilioConfig extends SMSConfig {
  @IsValue(SMSProvider.TWILIO)
  @EnvVar('SMS_PROVIDER')
  provider: SMSProvider = SMSProvider.TWILIO;

  @IsString()
  @EnvVar('TWILIO_ACCOUNT_SID')
  accountSID: string;

  @IsString()
  @EnvVar('TWILIO_AUTH_TOKEN')
  authToken: string;

  @IsString()
  @EnvVar('TWILIO_SMS_FROM')
  from: string;
}
```

### Add export to barrel file

```ts
// hsoa-library-config/src/schemas/index.ts

// ...
export * from './sms.config';
```

### Add method to `config.service.ts`

```ts
// hsoa-library-config/src/config.service.ts

// ....
@Injectable()
export class ConfigService {
  // ....

  /**
   * Get SMS configuration
   */
  getSMSConfig(serviceName?: string): SMSConfig {
    if (!this.loadedConfigs['sms']) {
      let smsConfig = new SMSConfig();
      smsConfig.loadFromEnv(serviceName);

      switch (smsConfig.provider) {
        case SMSProvider.TWILIO:
          smsConfig = new TwilioConfig();
          break;
      }

      smsConfig.loadFromEnv(serviceName);

      this.loadedConfigs['sms'] = smsConfig;
    }

    return this.loadedConfigs['sms'] as SMSConfig;
  }

  // ...
}
```

### Add test to `config.service.spec.ts`

```ts
// hsoa-library-config/src/config.service.spec.ts

// ...
jest.mock('./loaders/env-loader', () => {
  // ...
  describe('getSMSConfig', () => {
    beforeEach(() => {
      process.env.SMS_PROVIDER = 'twilio';
      process.env.TWILIO_ACCOUNT_SID = 'test-twilio-account-sid';
      process.env.TWILIO_AUTH_TOKEN = 'test-twilio-auth-token';
      process.env.TWILIO_SMS_FROM = '+11231231234';
    });

    it('should return sms configuration from environment variables', () => {
      const service = new ConfigService();
      const smsConfig = service.getSMSConfig('messaging') as TwilioConfig;

      expect(smsConfig.provider).toBe('twilio');
      expect(smsConfig.accountSID).toBe('test-twilio-account-sid');
      expect(smsConfig.authToken).toBe('test-twilio-auth-token');
      expect(smsConfig.from).toBe('+11231231234');
    });

    it('should throw error when required field is missing', () => {
      delete process.env.TWILIO_ACCOUNT_SID;
      const mockExit = jest.spyOn(process, 'exit').mockImplementation(() => {
        throw new Error('process.exit called');
      });
      const mockConsoleLog = jest.spyOn(console, 'log').mockImplementation();

      const service = new ConfigService();

      expect(() => service.getSMSConfig('messaging')).toThrow(
        'process.exit called',
      );
      expect(mockExit).toHaveBeenCalledWith(1);

      mockExit.mockRestore();
      mockConsoleLog.mockRestore();
    });

    it('should default to twilio provider when not specified', () => {
      delete process.env.SMS_PROVIDER;

      const service = new ConfigService();
      const smsConfig = service.getSMSConfig('messaging');

      expect(smsConfig.provider).toBe('twilio');
    });

    it('should throw error for unsupported provider', () => {
      process.env.SMS_PROVIDER = 'clerk';
      const mockExit = jest.spyOn(process, 'exit').mockImplementation(() => {
        throw new Error('process.exit called');
      });
      const mockConsoleLog = jest.spyOn(console, 'log').mockImplementation();

      const service = new ConfigService();

      expect(() => service.getSMSConfig('messaging')).toThrow(
        'process.exit called',
      );
      expect(mockExit).toHaveBeenCalledWith(1);

      mockExit.mockRestore();
      mockConsoleLog.mockRestore();
    });
  });

  // ...
});
```

### Use config service

Make sure to import the config service and module exported from `@hsoa/hsoa-library-config` and not `@nestjs/config`.

```ts
import { ConfigModule } from '@hsoa/hsoa-library-config';
// ...

@Module({
  imports: [
    ConfigModule,
    // ....
  ],
})
export class AppModule implements NestModule {
  // ...
}
```

```ts
// ...

@Injectable()
export class TwilioSmsService {
  // make sure config service is imported from hsoa-config-library
  constructor(private readonly configService: ConfigService) {
    // pre-load the config so that we know about config failures when the service bootstraps
    this.configService.getSMSConfig('messaging');
  }

  async sendSms(payload: SendSmsRequest): Promise<SendSmsResponse> {
    const twilioConfig: TwilioConfig =
      this.configService.getSMSConfig('messaging');

    const accountSid = twilioConfig.accountSID;
    const authToken = twilioConfig.authToken;
    const smsFrom = twilioConfig.from;

    // ...
  }
}
```

## Lazy Loading

Review the lazy loading reference [here](./LAZY_LOADING.md).
