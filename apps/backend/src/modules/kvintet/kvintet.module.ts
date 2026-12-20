import { PrismaModule } from '@/core/prisma/prisma.module';
import { BillingModule } from '@/modules/billing/billing.module';
import { FormingPreviewController } from '@/modules/kvintet/controllers/forming-preview.controller';
import { KvintetPreviewController } from '@/modules/kvintet/controllers/kvintet-preview.controller';
import { KvintetController } from '@/modules/kvintet/controllers/kvintet.controller';
import { KvintetRepository } from '@/modules/kvintet/repositories/kvintet.repository';
import { KvintetService } from '@/modules/kvintet/services/kvintet.service';
import { ProfileModule } from '@/modules/profile/profile.module';
import { AuthModule } from '@/shared/auth/auth.module';
import { Module } from '@nestjs/common';

@Module({
  // OnboardedGuard reads the profile, AccessGuard asks billing.
  imports: [PrismaModule, AuthModule, ProfileModule, BillingModule],
  controllers: [
    KvintetController,
    KvintetPreviewController,
    FormingPreviewController,
  ],
  providers: [KvintetService, KvintetRepository],
  exports: [KvintetService, KvintetRepository],
})
export class KvintetModule {}
