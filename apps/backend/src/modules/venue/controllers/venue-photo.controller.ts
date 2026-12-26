import { PartnerVenueService } from '@/modules/venue/services/partner-venue.service';
import { AuthenticatedUserGuard } from '@/shared/auth/guards/authenticated-user.guard';
import {
  Controller,
  Get,
  Header,
  Param,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';

@ApiTags('venues')
@ApiCookieAuth()
@UseGuards(AuthenticatedUserGuard)
@Controller('venues')
export class VenuePhotoController {
  constructor(private readonly service: PartnerVenueService) {}

  @SkipThrottle()
  @Get(':id/photo')
  // The URL carries the photo's version, so what is behind it never changes.
  @Header('Cache-Control', 'private, max-age=31536000, immutable')
  // Helmet's default (same-origin) would block the <img> locally, where the frontend has its own port.
  @Header('Cross-Origin-Resource-Policy', 'same-site')
  @ApiOperation({ summary: "A partner venue's photo" })
  @ApiUnauthorizedResponse({ description: 'Not signed in' })
  @ApiNotFoundResponse({ description: 'venue_not_found' })
  async photo(@Param('id') id: string): Promise<StreamableFile> {
    const { mimeType, data } = await this.service.getPhoto(id);
    return new StreamableFile(data, { type: mimeType });
  }
}
