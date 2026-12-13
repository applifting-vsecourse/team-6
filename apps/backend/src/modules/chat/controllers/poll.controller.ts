import {
  anyoneCanCloseAt,
  canClosePoll,
  Poll,
} from '@/modules/chat/domain/poll';
import { PollService } from '@/modules/chat/services/poll.service';
import { MemberGuard } from '@/modules/kvintet/guards/member.guard';
import { OnboardedGuard } from '@/modules/profile/guards/onboarded.guard';
import { User } from '@/shared/auth/decorators/user.decorator';
import { Identity } from '@/shared/auth/domain/identity';
import { AuthenticatedUserGuard } from '@/shared/auth/guards/authenticated-user.guard';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiCookieAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { SkipThrottle, Throttle } from '@nestjs/throttler';
import {
  ClosePollDto,
  CreatePollDto,
  PollDto,
  VotePollDto,
} from './dto/poll.dto';
import { PollIdPipe } from './poll-id.pipe';

const toDto = (poll: Poll, userId: string): PollDto => ({
  id: poll.id,
  status: poll.status,
  createdBy: poll.createdBy,
  canClose: poll.status === 'OPEN' && canClosePoll(poll, userId),
  anyoneCanCloseAt: anyoneCanCloseAt(poll).toISOString(),
  chosenStartsAt: poll.chosenStartsAt?.toISOString() ?? null,
  options: poll.options.map((option) => ({
    id: option.id,
    startsAt: option.startsAt.toISOString(),
    voterIds: option.voterIds,
    mine: option.voterIds.includes(userId),
  })),
  memberCount: poll.memberCount,
  votedCount: poll.votedCount,
});

@ApiTags('chat')
@ApiCookieAuth()
@UseGuards(AuthenticatedUserGuard, OnboardedGuard, MemberGuard)
@Controller('kvintets/mine/polls')
export class PollController {
  constructor(private readonly service: PollService) {}

  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @Post()
  @ApiOperation({
    summary: 'Start a date poll in my kvintet',
    description:
      '2 to 5 distinct future dates. Posts the poll into the chat as a message of kind POLL. A kvintet has at most one open poll.',
  })
  @ApiUnauthorizedResponse({ description: 'Not signed in' })
  @ApiForbiddenResponse({ description: 'Not a member of any kvintet' })
  @ApiConflictResponse({
    description:
      'The kvintet is not active (`kvintet_not_active`) or already has an open poll (`poll_already_open`)',
  })
  async create(
    @User() user: Identity,
    @Body() dto: CreatePollDto,
  ): Promise<PollDto> {
    return toDto(await this.service.create(user.id, dto.options), user.id);
  }

  @SkipThrottle()
  @Get(':id')
  @ApiOperation({
    summary: 'Read a poll',
    description:
      "Options with voters and the caller's own ticks. Clients poll it while it is open.",
  })
  @ApiUnauthorizedResponse({ description: 'Not signed in' })
  @ApiForbiddenResponse({ description: 'Not a member of any kvintet' })
  @ApiConflictResponse({ description: 'The kvintet is not active yet' })
  @ApiNotFoundResponse({
    description: "No such poll in the caller's kvintet (`poll_not_found`)",
  })
  async get(
    @User() user: Identity,
    @Param('id', PollIdPipe) id: number,
  ): Promise<PollDto> {
    return toDto(await this.service.get(user.id, id), user.id);
  }

  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @Put(':id/votes')
  @ApiOperation({
    summary: 'Vote in a poll',
    description:
      "Replaces the caller's ticks with `optionIds` (vote, change or withdraw). When every member has voted the poll closes by itself.",
  })
  @ApiUnauthorizedResponse({ description: 'Not signed in' })
  @ApiForbiddenResponse({ description: 'Not a member of any kvintet' })
  @ApiNotFoundResponse({ description: 'No such poll (`poll_not_found`)' })
  @ApiConflictResponse({
    description: 'Kvintet not active, or the poll is closed (`poll_closed`)',
  })
  async vote(
    @User() user: Identity,
    @Param('id', PollIdPipe) id: number,
    @Body() dto: VotePollDto,
  ): Promise<PollDto> {
    return toDto(await this.service.vote(user.id, id, dto.optionIds), user.id);
  }

  @Post(':id/close')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Close a poll with the leading date',
    description:
      'Most votes wins. On a tie the closer names the date with `optionId` (`poll_option_not_leading` for a date that is not at the top); without it the earlier date wins. Only the creator, or any member once the creator has left. Posts a SYSTEM line `poll_closed:<ISO date>`.',
  })
  @ApiUnauthorizedResponse({ description: 'Not signed in' })
  @ApiForbiddenResponse({
    description: 'Not a member, or not the creator (`poll_not_creator`)',
  })
  @ApiNotFoundResponse({ description: 'No such poll (`poll_not_found`)' })
  @ApiConflictResponse({
    description:
      'Kvintet not active, poll already closed (`poll_closed`), without votes (`poll_no_votes`) or the chosen date is not leading (`poll_option_not_leading`)',
  })
  async close(
    @User() user: Identity,
    @Param('id', PollIdPipe) id: number,
    @Body() dto: ClosePollDto,
  ): Promise<PollDto> {
    return toDto(await this.service.close(user.id, id, dto?.optionId), user.id);
  }
}
