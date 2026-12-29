import { MemberGuard } from '@/modules/kvintet/guards/member.guard';
import { OnboardedGuard } from '@/modules/profile/guards/onboarded.guard';
import {
  canVoteOnPlace,
  countVotes,
  isDiscountOpen,
  Place,
  votesNeeded,
} from '@/modules/venue/domain/place';
import { PlaceService } from '@/modules/venue/services/place.service';
import { User } from '@/shared/auth/decorators/user.decorator';
import { Identity } from '@/shared/auth/domain/identity';
import { AuthenticatedUserGuard } from '@/shared/auth/guards/authenticated-user.guard';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { SkipThrottle, Throttle } from '@nestjs/throttler';
import {
  HideVenueTipDto,
  PlaceDto,
  SuggestPlaceDto,
  VotePlaceDto,
  WhereToMeetDto,
} from './dto/place.dto';
import { PlaceIdPipe } from './place-id.pipe';

const toDto = (place: Place, userId: string, now = new Date()): PlaceDto => {
  const { works, elsewhere } = countVotes(place.votes);
  return {
    id: place.id,
    status:
      place.status === 'VOTING' && !place.isPartner
        ? 'PARTNER_ENDED'
        : place.status,
    startsAt: place.startsAt.toISOString(),
    createdAt: place.createdAt.toISOString(),
    venue: place.venue,
    suggestedBy: place.suggestedBy && {
      name: place.suggestedBy.name,
      isMe: place.suggestedBy.id === userId,
    },
    worksCount: works,
    elsewhereCount: elsewhere,
    myVote: place.votes.find((vote) => vote.userId === userId)?.works ?? null,
    canVote: canVoteOnPlace(place, now),
    isDiscountOpen: isDiscountOpen(place, now),
    memberCount: place.memberCount,
    votesNeeded: votesNeeded(place.memberCount),
  };
};

/** Where the caller's kvintet meets (#293). */
@ApiTags('venues')
@ApiCookieAuth()
@ApiUnauthorizedResponse({ description: 'Not signed in' })
@ApiForbiddenResponse({ description: 'Not a member of any kvintet' })
@UseGuards(AuthenticatedUserGuard, OnboardedGuard, MemberGuard)
@Controller('kvintets/mine')
export class PlaceController {
  constructor(private readonly service: PlaceService) {}

  @SkipThrottle()
  @Get('venue')
  @ApiOperation({
    summary: 'The "Where to meet" card of my kvintet',
    description:
      'A partner venue within the distance of every member once a date is set, or the place card the group votes on or agreed on. Reading a tip counts it for the venue, once per meeting.',
  })
  @ApiOkResponse({ type: WhereToMeetDto })
  @ApiConflictResponse({ description: 'The kvintet is not active yet' })
  async whereToMeet(@User() user: Identity): Promise<WhereToMeetDto> {
    const { meeting, venue, hidden, place, missingLocation } =
      await this.service.whereToMeet(user.id);
    return {
      meeting: meeting && {
        startsAt: meeting.startsAt.toISOString(),
        isFirst: meeting.isFirst,
      },
      venue,
      hidden,
      place: place && toDto(place, user.id),
      missingLocation,
    };
  }

  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @Put('venue/hidden')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Hide the tip for the whole kvintet, or show it again',
    description: 'Lasts until the next date poll closes.',
  })
  @ApiNoContentResponse()
  @ApiConflictResponse({ description: 'kvintet_not_active, no_meeting_date' })
  setHidden(
    @User() user: Identity,
    @Body() dto: HideVenueTipDto,
  ): Promise<void> {
    return this.service.setHidden(user.id, dto.hidden);
  }

  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @Post('places')
  @ApiOperation({
    summary: 'Suggest the partner venue in the chat',
    description:
      'Posts a message of kind PLACE. A meeting has one place card: a new one replaces a declined one.',
  })
  @ApiCreatedResponse({ type: PlaceDto })
  @ApiConflictResponse({
    description:
      'kvintet_not_active, no_meeting_date, venue_not_available, place_already_suggested',
  })
  async suggest(
    @User() user: Identity,
    @Body() dto: SuggestPlaceDto,
  ): Promise<PlaceDto> {
    return toDto(await this.service.suggest(user.id, dto.venueId), user.id);
  }

  @SkipThrottle()
  @Get('places/:id')
  @ApiOperation({ summary: 'Read a place card' })
  @ApiOkResponse({ type: PlaceDto })
  @ApiNotFoundResponse({ description: 'place_not_found' })
  @ApiConflictResponse({ description: 'The kvintet is not active yet' })
  async get(
    @User() user: Identity,
    @Param('id', PlaceIdPipe) id: number,
  ): Promise<PlaceDto> {
    return toDto(await this.service.get(user.id, id), user.id);
  }

  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @Put('places/:id/vote')
  @ApiOperation({
    summary: 'Vote on a place card',
    description:
      'Can be changed or taken back until a majority of the members (3 of 5) picks one side.',
  })
  @ApiOkResponse({ type: PlaceDto })
  @ApiNotFoundResponse({ description: 'place_not_found' })
  @ApiConflictResponse({ description: 'kvintet_not_active, place_closed' })
  async vote(
    @User() user: Identity,
    @Param('id', PlaceIdPipe) id: number,
    @Body() dto: VotePlaceDto,
  ): Promise<PlaceDto> {
    return toDto(await this.service.vote(user.id, id, dto.works), user.id);
  }

  @Post('places/:id/discount-shown')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Count that I opened the discount',
    description:
      'Only on the meeting day, once per member. The venue learns the number, never who.',
  })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ description: 'place_not_found' })
  @ApiConflictResponse({ description: 'kvintet_not_active, discount_not_open' })
  discountShown(
    @User() user: Identity,
    @Param('id', PlaceIdPipe) id: number,
  ): Promise<void> {
    return this.service.discountShown(user.id, id);
  }
}
