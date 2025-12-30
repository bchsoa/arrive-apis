import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ConfigModule } from '@hsoa/hsoa-library-config';
import { AuthModule } from '@hsoa/hsoa-library-auth';
import {
  LoggingModule,
  CorrelationIdMiddleware,
  HttpLoggingMiddleware,
} from '@hsoa/hsoa-library-logging';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AgreementsModule } from './modules/agreements/agreements.module';
import { EsignModule } from './modules/esign/esign.module';
import { ProfileModule } from './modules/profile/profile.module';

@Module({
  imports: [
    ConfigModule,
    AuthModule,
    LoggingModule,
    AgreementsModule,
    EsignModule,
    ProfileModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(CorrelationIdMiddleware, HttpLoggingMiddleware)
      .forRoutes('*');
  }
}
