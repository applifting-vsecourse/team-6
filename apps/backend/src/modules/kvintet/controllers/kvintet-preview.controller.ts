import { KvintetService } from '@/modules/kvintet/services/kvintet.service';
import { User } from '@/shared/auth/decorators/user.decorator';
import { Identity } from '@/shared/auth/domain/identity';
import { AuthenticatedUserGuard } from '@/shared/auth/guards/authenticated-user.guard';
import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { PreviewDto, PreviewRequestDto } from './dto/preview.dto';

// Its own controller: the people asking are still in onboarding, so `OnboardedGuard`,
// which guards the rest of the kvintet routes, must not apply.
@ApiTags('kvintets')
@ApiCookieAuth()
@UseGuards(AuthenticatedUserGuard)
@Controller('kvintets')
export class KvintetPreviewController {
  constructor(private readonly service: KvintetService) {}

  @Post('preview')
  @HttpCode(200)
  // Per client IP, and a campus shares one: room for several people onboarding at once.
  @Throttle({ default: { limit: 120, ttl: 60000 } })
  @ApiOperation({
    summary: 'Preview the matches for onboarding answers',
    description:
      'How many open kvintets fit the answers sent (saved or not; all of them, flagged `fallback`, when none reaches the match threshold), and the best five of them by title, cover, seats and shared times. No members, reasons or scores; nothing is stored. 409 if the caller is already in a kvintet.',
  })
  @ApiOkResponse({ type: PreviewDto })
  @ApiUnauthorizedResponse({ description: 'Not signed in' })
  preview(
    @User() user: Identity,
    @Body() dto: PreviewRequestDto,
  ): Promise<PreviewDto> {
    return this.service.preview(user.id, dto);
  }
}
