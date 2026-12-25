import { TrialInviteService } from '@/modules/billing/services/trial-invite.service';
import { AdminGuard } from '@/shared/auth/guards/admin.guard';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiGoneResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  CreateTrialInviteDto,
  TrialInviteCheckDto,
  TrialInviteDto,
} from './dto/trial-invite.dto';

/** The team's sign-up links for a month free (#256). */
@ApiTags('admin')
@ApiCookieAuth()
@ApiUnauthorizedResponse({ description: 'Not signed in' })
@ApiForbiddenResponse({ description: 'Not an admin' })
@UseGuards(AdminGuard)
@Controller('admin/trial-invites')
export class TrialInviteAdminController {
  constructor(private readonly trialInviteService: TrialInviteService) {}

  @Post()
  @ApiOperation({ summary: 'Create a reusable trial link' })
  @ApiCreatedResponse({ type: TrialInviteDto })
  @ApiBadRequestResponse({
    description: 'trial_invite_expiry_past or validation_failed',
  })
  create(@Body() dto: CreateTrialInviteDto): Promise<TrialInviteDto> {
    return this.trialInviteService.create(dto.expiresAt);
  }

  @Get()
  @ApiOperation({ summary: 'All trial links, newest first' })
  @ApiOkResponse({ type: TrialInviteDto, isArray: true })
  list(): Promise<TrialInviteDto[]> {
    return this.trialInviteService.list();
  }

  @Post(':id/expire')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'End a link now; trials already granted stay' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ description: 'trial_invite_not_found' })
  expire(@Param('id') id: string): Promise<void> {
    return this.trialInviteService.expire(id);
  }
}

/** Read by the sign-up page before the account exists, so it can say why there is no free month. */
@ApiTags('billing')
@Controller('trial-invites')
export class TrialInviteController {
  constructor(private readonly trialInviteService: TrialInviteService) {}

  @Get(':code')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Is this trial link valid' })
  @ApiOkResponse({ type: TrialInviteCheckDto })
  @ApiNotFoundResponse({ description: 'trial_invite_not_found' })
  @ApiGoneResponse({ description: 'trial_invite_expired' })
  check(@Param('code') code: string): Promise<TrialInviteCheckDto> {
    return this.trialInviteService.check(code);
  }
}
