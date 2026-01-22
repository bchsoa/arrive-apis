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

### Create schema for configuration domain

In this case the configuration domain is SMS. If the configuration doesn’t need to extensible based on provider then you can skip the provider config and name the file something more specific.

```ts
// hsoa-library-config/src/schemas/sms.schema.ts

import { z } from 'zod';

/**
 * SMS provider types
 */
export enum SMSProvider {
  TWILIO = 'twilio',
}

/**
 * Base sms configuration schema
 */
export const SMSConfigSchema = z.object({
  provider: z.nativeEnum(SMSProvider),
});

/**
 * Twilio configuration schema
 */
export const TwilioConfigSchema = z.object({
  provider: z.literal(SMSProvider.TWILIO),
  accountSID: z.string().min(1, 'TWILIO_ACCOUNT_SID is required'),
  authToken: z.string().min(1, 'TWILIO_AUTH_TOKEN is required'),
  from: z.string().min(1, 'TWILIO_SMS_FROM is required'),
});

/**
 * Type definitions
 */
export type SMSConfig = z.infer<typeof SMSConfigSchema>;
export type TwilioConfig = z.infer<typeof TwilioConfigSchema>;

/**
 * Union type for all provider configs
 */
export type SMSProviderConfig = TwilioConfig; // | ClerkConfig | VonageConfig | PlivoConfig
```

### Add export to barrel file

```ts
// hsoa-library-config/src/schemas/index.ts

// ...
export * from './sms.schema';
```

### Add method to `config.service.ts`

```ts
// hsoa-library-config/src/config.service.ts

// ....
@Injectable()
export class ConfigService {
  // ....

  /**
   * Load and validate SMS Config
   */
  getSMSConfig(serviceName: string): SMSProviderConfig {
    const provider = EnvLoader.getString('SMS_PROVIDER', SMSProvider.TWILIO);

    if (provider == SMSProvider.TWILIO.valueOf()) {
      const rawConfig: TwilioConfig = {
        provider: SMSProvider.TWILIO,
        accountSID: EnvLoader.getString('TWILIO_ACCOUNT_SID'),
        authToken: EnvLoader.getString('TWILIO_AUTH_TOKEN'),
        from: EnvLoader.getString('TWILIO_SMS_FROM'),
      };

      return ConfigValidator.validateOrExit(
        TwilioConfigSchema,
        rawConfig,
        serviceName,
      );
    }

    throw new Error(`Unsupported sms provider: ${provider}`);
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
      const smsConfig = service.getSMSConfig('messaging');

      expect(smsConfig.provider).toBe('twilio');
      expect(smsConfig.accountSID).toBe('test-twilio-account-sid');
      expect(smsConfig.authToken).toBe('test-twilio-auth-token');
      expect(smsConfig.from).toBe('+11231231234');
    });

    it('should throw error when required field is missing', () => {
      delete process.env.TWILIO_ACCOUNT_SID;
      const service = new ConfigService();

      expect(() => service.getSMSConfig('messaging')).toThrow(
        'Environment variable TWILIO_ACCOUNT_SID is required',
      );
    });

    it('should default to twilio provider when not specified', () => {
      delete process.env.SMS_PROVIDER;

      const service = new ConfigService();
      const smsConfig = service.getSMSConfig('messaging');

      expect(smsConfig.provider).toBe('twilio');
    });

    it('should throw error for unsupported provider', () => {
      process.env.SMS_PROVIDER = 'clerk';
      const service = new ConfigService();

      expect(() => service.getSMSConfig('messaging')).toThrow(
        'Unsupported sms provider: clerk',
      );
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
  constructor(private readonly configService: ConfigService) {}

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
