import { PrismaModule } from '@/core/prisma/prisma.module';
import { BillingModule } from '@/modules/billing/billing.module';
import { FormingPreviewController } from '@/modules/kvintet/controllers/forming-preview.controller';
import { KvintetPreviewController } from '@/modules/kvintet/controllers/kvintet-preview.controller';
import { KvintetController } from '@/modules/kvintet/controllers/kvintet.controller';
import { KvintetRepository } from '@/modules/kvintet/repositories/kvintet.repository';
import { KvintetService } from '@/modules/kvintet/services/kvintet.service';
import { AuthModule } from '@/shared/auth/auth.module';
import { Module } from '@nestjs/common';

@Module({
  imports: [PrismaModule, AuthModule, BillingModule],
  controllers: [
    KvintetController,
    KvintetPreviewController,
    FormingPreviewController,
  ],
  providers: [KvintetService, KvintetRepository],
  exports: [KvintetService, KvintetRepository],
})
export class KvintetModule {}
