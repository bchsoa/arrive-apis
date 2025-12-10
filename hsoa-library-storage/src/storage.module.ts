import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@hsoa/hsoa-library-config';
import { StorageProvider } from './abstracts/storage-provider.abstract';
import { StorageService } from './services/storage.service';

@Global()
@Module({
  imports: [ConfigModule],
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
