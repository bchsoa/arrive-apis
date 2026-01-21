import { Module } from '@nestjs/common';
import { LoggingModule } from '@hsoa/hsoa-library-logging';
import { PostHogService } from './posthog.service';

@Module({
  imports: [LoggingModule],
  providers: [PostHogService],
  exports: [PostHogService],
})
export class PostHogModule {}
