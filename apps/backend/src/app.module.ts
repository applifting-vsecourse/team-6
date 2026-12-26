import { ConfigModule } from '@applifting-io/nestjs-decorated-config';
import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AccountModule } from './modules/account/account.module';
import { AdminModule } from './modules/admin/admin.module';
import { BillingModule } from './modules/billing/billing.module';
import { ChatModule } from './modules/chat/chat.module';
import { KvintetModule } from './modules/kvintet/kvintet.module';
import { ProfileModule } from './modules/profile/profile.module';
import { ReferenceModule } from './modules/reference/reference.module';
import { StudentModule } from './modules/student/student.module';
import { VenueModule } from './modules/venue/venue.module';
import { WelcomeModule } from './modules/welcome/welcome.module';
import { AuthModule } from './shared/auth/auth.module';
import { Config } from './shared/config/config.service';
import { AllExceptionsFilter } from './shared/errors/all-exceptions.filter';

const imports = [
  ConfigModule.forRootAsync(Config, { validate: true }),
  ThrottlerModule.forRoot([
    {
      ttl: 60000,
      limit: 300,
    },
  ]),
  AuthModule,
  AccountModule,
  AdminModule,
  WelcomeModule,
  ReferenceModule,
  ProfileModule,
  KvintetModule,
  ChatModule,
  StudentModule,
  BillingModule,
  VenueModule,
];

@Module({
  imports,
  providers: [
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
