import { PrismaModule } from '@/core/prisma/prisma.module';
import { StudentModule } from '@/modules/student/student.module';
import { AuthModule } from '@/shared/auth/auth.module';
import {
  createStripeClient,
  StripeClient,
} from '@/shared/auth/config/better-auth.config';
import { Config } from '@/shared/config/config.service';
import { Module } from '@nestjs/common';
import {
  BillingDemoAdminController,
  BillingDemoController,
} from './controllers/billing-demo.controller';
import { BillingController } from './controllers/billing.controller';
import {
  TrialInviteAdminController,
  TrialInviteController,
} from './controllers/trial-invite.controller';
import { AccessGuard } from './guards/access.guard';
import { BillingDemoRepository } from './repositories/billing-demo.repository';
import { BillingRepository } from './repositories/billing.repository';
import { TrialInviteRepository } from './repositories/trial-invite.repository';
import { BillingDemoService } from './services/billing-demo.service';
import { BillingService, STRIPE_CLIENT } from './services/billing.service';
import { TrialInviteService } from './services/trial-invite.service';

@Module({
  imports: [PrismaModule, AuthModule, StudentModule],
  controllers: [
    BillingController,
    BillingDemoController,
    BillingDemoAdminController,
    TrialInviteAdminController,
    TrialInviteController,
  ],
  providers: [
    BillingService,
    BillingRepository,
    BillingDemoService,
    BillingDemoRepository,
    TrialInviteService,
    TrialInviteRepository,
    AccessGuard,
    {
      provide: STRIPE_CLIENT,
      useFactory: (config: Config): StripeClient | null =>
        config.billingEnabled
          ? createStripeClient(config.stripeSecretKey!)
          : null,
      inject: [Config],
    },
  ],
  exports: [BillingService, AccessGuard],
})
export class BillingModule {}
