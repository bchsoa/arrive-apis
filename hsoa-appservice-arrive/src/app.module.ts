import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AgreementsModule } from './modules/agreements/agreements.module';

@Module({
  imports: [AgreementsModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
