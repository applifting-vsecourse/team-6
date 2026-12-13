import { AccessGuard } from '@/modules/billing/guards/access.guard';
import { MemberGuard } from '@/modules/kvintet/guards/member.guard';
import { KvintetService } from '@/modules/kvintet/services/kvintet.service';
import { OnboardedGuard } from '@/modules/profile/guards/onboarded.guard';
import { User } from '@/shared/auth/decorators/user.decorator';
import { Identity } from '@/shared/auth/domain/identity';
import { AuthenticatedUserGuard } from '@/shared/auth/guards/authenticated-user.guard';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiCookieAuth,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import type { Response } from 'express';
import { FeedDto } from './dto/feed-item.dto';
import { FeedQueryDto } from './dto/feed-query.dto';
import { KvintetDetailsDto } from './dto/kvintet-details.dto';
import { MembershipDto } from './dto/membership.dto';
import { StartedKvintetDto, StartKvintetDto } from './dto/start-kvintet.dto';

@ApiTags('kvintets')
@ApiCookieAuth()
@UseGuards(AuthenticatedUserGuard, OnboardedGuard)
@Controller('kvintets')
export class KvintetController {
  constructor(private readonly service: KvintetService) {}

  @SkipThrottle()
  @Get('membership')
  @ApiOperation({
    summary: 'Is the caller in a kvintet?',
    description:
      'Lets the UI tell members from everyone else; the feed itself answers 409 to members.',
  })
  membership(@User() user: Identity): Promise<MembershipDto> {
    return this.service.membership(user.id);
  }

  @Get('feed')
  @ApiOperation({
    summary: 'Open kvintets',
    description:
      'Every kvintet that still has a free seat, ranked by how well it suits the caller, optionally only those in one category. `matches` says whether an item reaches the match threshold; `fallback` is true when none does. Each lists up to three reasons; the score is never sent. Members appear by role and interests only. 400 for an unknown category, 409 if the caller is already in a kvintet.',
  })
  feed(@User() user: Identity, @Query() query: FeedQueryDto): Promise<FeedDto> {
    return this.service.feed(user.id, query.category);
  }

  @Post()
  @UseGuards(AccessGuard)
  @ApiOperation({
    summary: 'Start a kvintet',
    description: 'Creates a kvintet with the caller as its first member.',
  })
  start(
    @User() user: Identity,
    @Body() dto: StartKvintetDto,
  ): Promise<StartedKvintetDto> {
    return this.service.start(user.id, {
      title: dto.title,
      categorySlugs: dto.categorySlugs,
      description: dto.description,
    });
  }

  @Post(':id/members')
  @UseGuards(AccessGuard)
  @HttpCode(204)
  @ApiOperation({ summary: 'Join a kvintet' })
  join(
    @User() user: Identity,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.service.join(user.id, id);
  }

  @SkipThrottle()
  @Get('mine')
  @ApiOperation({
    summary: 'Get my kvintet',
    description:
      'Returns details of the kvintet or proposal the caller belongs to.',
  })
  @ApiOkResponse({ type: KvintetDetailsDto })
  @ApiNoContentResponse({ description: 'The caller is in no kvintet' })
  @ApiUnauthorizedResponse({ description: 'Not signed in' })
  @ApiForbiddenResponse({ description: 'Onboarding is not finished' })
  async getMyKvintet(
    @User() user: Identity,
    @Res({ passthrough: true }) response: Response,
  ): Promise<KvintetDetailsDto | undefined> {
    const details = await this.service.getMyKvintet(user.id);
    if (!details) {
      response.status(HttpStatus.NO_CONTENT);
      return;
    }
    return {
      ...details,
      createdAt: details.createdAt.toISOString(),
      activatedAt: details.activatedAt
        ? details.activatedAt.toISOString()
        : null,
    };
  }

  @Post('mine/vote')
  @UseGuards(MemberGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Vote to start kvintet',
    description:
      'Casts a vote to start the kvintet now. Only available in proposals with 3-4 members.',
  })
  @ApiOkResponse({ type: KvintetDetailsDto })
  @ApiUnauthorizedResponse({ description: 'Not signed in' })
  @ApiForbiddenResponse({ description: 'Not a member of any kvintet' })
  @ApiConflictResponse({
    description:
      '`voting_not_open` (started, or too few members) or `already_voted`',
  })
  async vote(@User() user: Identity): Promise<KvintetDetailsDto> {
    const details = await this.service.vote(user.id);
    return {
      ...details,
      createdAt: details.createdAt.toISOString(),
      activatedAt: details.activatedAt
        ? details.activatedAt.toISOString()
        : null,
    };
  }

  @Post('mine/begins-seen')
  @UseGuards(MemberGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Mark the "Kvintet begins" page as seen',
    description:
      'Records that the caller has opened the page. Does nothing while the kvintet is still forming and when it is already marked.',
  })
  @ApiUnauthorizedResponse({ description: 'Not signed in' })
  @ApiForbiddenResponse({ description: 'Not a member of any kvintet' })
  markBeginsSeen(@User() user: Identity): Promise<void> {
    return this.service.markBeginsSeen(user.id);
  }

  @Delete('mine/membership')
  @UseGuards(MemberGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Leave kvintet',
    description: 'Leaves the current kvintet or proposal.',
  })
  @ApiOkResponse({
    schema: {
      type: 'object',
      properties: { success: { type: 'boolean', example: true } },
    },
  })
  @ApiUnauthorizedResponse({ description: 'Not signed in' })
  @ApiForbiddenResponse({ description: 'Not a member of any kvintet' })
  async leave(@User() user: Identity): Promise<{ success: boolean }> {
    return this.service.leave(user.id);
  }
}
