import { PrismaModule } from '@/core/prisma/prisma.module';
import { StudentModule } from '@/modules/student/student.module';
import { AuthModule } from '@/shared/auth/auth.module';
import {
  createStripeClient,
  StripeClient,
} from '@/shared/auth/config/better-auth.config';
import { Config } from '@/shared/config/config.service';
import { Module } from '@nestjs/common';
import { BillingController } from './controllers/billing.controller';
import {
  TrialInviteAdminController,
  TrialInviteController,
} from './controllers/trial-invite.controller';
import { AccessGuard } from './guards/access.guard';
import { BillingRepository } from './repositories/billing.repository';
import { TrialInviteRepository } from './repositories/trial-invite.repository';
import { BillingService, STRIPE_CLIENT } from './services/billing.service';
import { TrialInviteService } from './services/trial-invite.service';

@Module({
  imports: [PrismaModule, AuthModule, StudentModule],
  controllers: [
    BillingController,
    TrialInviteAdminController,
    TrialInviteController,
  ],
  providers: [
    BillingService,
    BillingRepository,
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
