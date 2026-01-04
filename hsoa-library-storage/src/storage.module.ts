import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@hsoa/hsoa-library-config';
import { LoggingModule } from '@hsoa/hsoa-library-logging';
import { StorageProvider } from './abstracts/storage-provider.abstract';
import { StorageService } from './services/storage.service';

@Global()
@Module({
  imports: [ConfigModule, LoggingModule],
  providers: [
    ConfigService,
    {
      provide: StorageProvider,
      useClass: StorageService,
    },
  ],
  exports: [StorageProvider],
})
export class StorageModule {}
