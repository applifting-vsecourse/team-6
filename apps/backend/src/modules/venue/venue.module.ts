import { PrismaModule } from '@/core/prisma/prisma.module';
import { KvintetModule } from '@/modules/kvintet/kvintet.module';
import { ProfileModule } from '@/modules/profile/profile.module';
import { AuthModule } from '@/shared/auth/auth.module';
import { Module } from '@nestjs/common';
import { PartnerVenueController } from './controllers/partner-venue.controller';
import { PlaceController } from './controllers/place.controller';
import { VenuePhotoController } from './controllers/venue-photo.controller';
import { PartnerVenueRepository } from './repositories/partner-venue.repository';
import { PlaceRepository } from './repositories/place.repository';
import { PartnerVenueService } from './services/partner-venue.service';
import { PlaceService } from './services/place.service';

@Module({
  // OnboardedGuard reads the profile, MemberGuard the membership.
  imports: [PrismaModule, AuthModule, ProfileModule, KvintetModule],
  controllers: [PartnerVenueController, PlaceController, VenuePhotoController],
  providers: [
    PartnerVenueService,
    PartnerVenueRepository,
    PlaceService,
    PlaceRepository,
  ],
})
export class VenueModule {}
