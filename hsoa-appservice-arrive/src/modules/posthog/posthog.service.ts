import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import { ConfigService } from '@hsoa/hsoa-library-config';
import { PostHog } from 'posthog-node';

@Injectable()
export class PostHogService implements OnModuleInit, OnModuleDestroy {
  private client: PostHog | null = null;
  private isEnabled = false;

  constructor(
    private readonly logger: LoggerService,
    private readonly configService: ConfigService,
  ) {}

  onModuleInit() {
    const postHogConfig = this.configService.getPostHogConfig('arrive');

    if (postHogConfig && postHogConfig.enabled && postHogConfig.apiKey) {
      this.client = new PostHog(postHogConfig.apiKey, {
        host: postHogConfig.host,
        // Use config-driven flush settings
        flushAt: postHogConfig.flushAt,
        flushInterval: postHogConfig.flushInterval,
      });
      this.isEnabled = true;
      this.logger.logWithMeta('info', 'PostHog client initialized', {
        host: postHogConfig.host,
        flushAt: postHogConfig.flushAt,
        flushInterval: postHogConfig.flushInterval,
      });
    } else if (postHogConfig && !postHogConfig.enabled) {
      this.logger.warn(
        'PostHog is configured but disabled via POSTHOG_ENABLED=false',
      );
    } else {
      this.logger.warn(
        'PostHog API key not configured, feature flags disabled',
      );
    }
  }

  async onModuleDestroy() {
    if (this.client) {
      await this.client.shutdown();
    }
  }

  async getFeatureFlag(
    flagKey: string,
    distinctId: string,
    defaultValue = false,
  ): Promise<boolean | string> {
    if (!this.isEnabled || !this.client) {
      this.logger.logWithMeta(
        'debug',
        'PostHog not enabled, returning default value',
        {
          flagKey,
          defaultValue,
        },
      );
      return defaultValue;
    }

    try {
      const flagValue = await this.client.getFeatureFlag(flagKey, distinctId);
      this.logger.logWithMeta('info', 'PostHog feature flag retrieved', {
        flagKey,
        distinctId,
        flagValue,
      });
      return flagValue ?? defaultValue;
    } catch (error) {
      this.logger.logWithMeta('error', 'Failed to get PostHog feature flag', {
        flagKey,
        distinctId,
        error: error instanceof Error ? error.message : String(error),
      });
      return defaultValue;
    }
  }

  async isFeatureEnabled(
    flagKey: string,
    distinctId: string,
  ): Promise<boolean> {
    if (!this.isEnabled || !this.client) {
      return false;
    }

    try {
      const isEnabled = await this.client.isFeatureEnabled(flagKey, distinctId);
      this.logger.logWithMeta('info', 'PostHog feature flag enabled check', {
        flagKey,
        distinctId,
        isEnabled,
      });
      return isEnabled ?? false;
    } catch (error) {
      this.logger.logWithMeta('error', 'Failed to check PostHog feature flag', {
        flagKey,
        distinctId,
        error: error instanceof Error ? error.message : String(error),
      });
      return false;
    }
  }

  /**
   * Test a feature flag and return detailed information
   * Useful for testing and validation of PostHog integration
   */
  async testFlag(
    flagKey: string,
    distinctId: string,
  ): Promise<{
    userId: string;
    flagKey: string;
    flagValue: boolean | string;
    isEnabled: boolean;
    timestamp: string;
  }> {
    const flagValue = await this.getFeatureFlag(flagKey, distinctId);
    const timestamp = new Date().toISOString();

    const result = {
      userId: distinctId,
      flagKey,
      flagValue,
      isEnabled: this.isEnabled,
      timestamp,
    };

    this.logger.logWithMeta('info', 'PostHog test flag check', result);
    console.log(
      `[PostHog Test] User: ${distinctId}, Flag: ${flagKey}, Value: ${JSON.stringify(flagValue)}, Enabled: ${this.isEnabled}`,
    );

    return result;
  }
}
