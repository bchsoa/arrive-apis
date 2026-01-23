import { Module } from '@nestjs/common';
import { LoggingModule } from '@hsoa/hsoa-library-logging';
import { ConfigModule } from '@hsoa/hsoa-library-config';
import { PostHogService } from './posthog.service';

@Module({
  imports: [LoggingModule, ConfigModule],
  providers: [PostHogService],
  exports: [PostHogService],
})
export class PostHogModule {}
