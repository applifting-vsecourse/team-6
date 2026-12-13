import { KvintetService } from '@/modules/kvintet/services/kvintet.service';
import { Controller, Get, Header } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { FormingPreviewDto } from './dto/forming-preview.dto';

/**
 * The one unauthenticated read of kvintet data: the landing page's "Forming right now" strip.
 * Kept apart from `KvintetController`, whose class-level guards are what make every other route
 * private.
 */
@ApiTags('kvintets')
@Controller('kvintets')
export class FormingPreviewController {
  constructor(private readonly service: KvintetService) {}

  @Get('forming-preview')
  // Anyone can call it, so it is cheap to serve (a minute's cache) and tighter than the default.
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @Header('Cache-Control', 'public, max-age=60')
  @ApiOperation({
    summary: 'Forming kvintets for the landing page',
    description:
      'No sign-in needed. The three newest forming kvintets with title, description, categories, seats taken and a role per member. Never a name, a tag or an id of a person.',
  })
  formingPreview(): Promise<FormingPreviewDto> {
    return this.service.formingPreview();
  }
}
