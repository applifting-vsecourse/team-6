import {
  isDiscountOpen,
  Place,
  WhereToMeet,
} from '@/modules/venue/domain/place';
import { PlaceRepository } from '@/modules/venue/repositories/place.repository';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';

const conflict = (code: string, message: string): ConflictException =>
  new ConflictException({ code, message });

const denied = (
  result: 'not_member' | 'not_active',
): ForbiddenException | ConflictException =>
  result === 'not_member'
    ? new ForbiddenException({
        code: 'forbidden',
        message: 'Caller is not a member of any kvintet',
      })
    : conflict(
        'kvintet_not_active',
        'Meeting places open when the kvintet is active',
      );

const noMeeting = (): ConflictException =>
  conflict('no_meeting_date', 'The kvintet has no upcoming meeting date');

const NO_CARD = {
  venue: null,
  hidden: null,
  place: null,
  missingLocation: null,
} as const;

@Injectable()
export class PlaceService {
  private readonly logger = new Logger(PlaceService.name);

  constructor(private readonly repository: PlaceRepository) {}

  private async kvintetOf(userId: string): Promise<string> {
    const access = await this.repository.findAccess(userId);
    if (!access) throw denied('not_member');
    if (!access.active) throw denied('not_active');
    return access.kvintetId;
  }

  /** A card in the chat goes before the tip, and a hidden tip is only mentioned when there would be one. */
  async whereToMeet(userId: string, now = new Date()): Promise<WhereToMeet> {
    const kvintetId = await this.kvintetOf(userId);
    const meeting = await this.repository.findMeeting(kvintetId, now);
    if (!meeting) {
      return { ...NO_CARD, meeting: null };
    }

    const current = await this.repository.findCurrentPlace(meeting.pollId, now);
    // A card whose venue stopped being a partner says so in the chat; here the next tip takes over.
    const place =
      current?.status === 'VOTING' && !current.isPartner ? null : current;
    if (place && place.status !== 'DECLINED') {
      return { ...NO_CARD, meeting, place };
    }

    const venue = await this.repository.findVenue(
      kvintetId,
      meeting.pollId,
      now,
    );
    if (place) return { ...NO_CARD, meeting, venue, place };

    const hidden = await this.repository.findHidden(meeting.pollId);
    if (!venue) {
      // A group that hid the tip is not asked for anything to get it back.
      const missingLocation = hidden
        ? null
        : await this.repository.findMissingLocation(
            kvintetId,
            meeting.pollId,
            userId,
            now,
          );
      return { ...NO_CARD, meeting, missingLocation };
    }
    if (hidden) return { ...NO_CARD, meeting, hidden };

    // Best effort, like the feed snapshot: a lost count must not take the page down.
    await this.repository
      .recordSuggested(kvintetId, meeting.pollId, venue.id)
      .catch((error: unknown) =>
        this.logger.error('Counting a suggested venue failed', error),
      );
    return { ...NO_CARD, meeting, venue };
  }

  async setHidden(
    userId: string,
    hidden: boolean,
    now = new Date(),
  ): Promise<void> {
    const kvintetId = await this.kvintetOf(userId);
    const { result } = await this.repository.setHidden(
      kvintetId,
      userId,
      hidden,
      now,
    );
    if (result === 'not_member' || result === 'not_active') {
      throw denied(result);
    }
    if (result === 'no_meeting') throw noMeeting();
  }

  async get(userId: string, id: number, now = new Date()): Promise<Place> {
    const place = await this.repository.findPlace(
      await this.kvintetOf(userId),
      id,
      now,
    );
    if (!place) {
      throw new NotFoundException({
        code: 'place_not_found',
        message: 'Place not found',
      });
    }
    return place;
  }

  async suggest(
    userId: string,
    venueId: string,
    now = new Date(),
  ): Promise<Place> {
    const kvintetId = await this.kvintetOf(userId);
    const outcome = await this.repository.suggest(
      kvintetId,
      userId,
      venueId,
      now,
    );
    switch (outcome.result) {
      case 'not_member':
      case 'not_active':
        throw denied(outcome.result);
      case 'no_meeting':
        throw noMeeting();
      case 'not_available':
        throw conflict(
          'venue_not_available',
          'This venue is no longer suggested to the kvintet',
        );
      case 'already_suggested':
        throw conflict(
          'place_already_suggested',
          'The meeting already has a place card',
        );
      case 'created':
        return this.get(userId, outcome.placeId, now);
    }
  }

  async vote(
    userId: string,
    id: number,
    works: boolean | null,
    now = new Date(),
  ): Promise<Place> {
    const kvintetId = await this.kvintetOf(userId);
    const { result } = await this.repository.vote(
      kvintetId,
      userId,
      id,
      works,
      now,
    );
    if (result === 'not_member' || result === 'not_active') {
      throw denied(result);
    }
    if (result === 'closed') {
      throw conflict('place_closed', 'The place can no longer be voted on');
    }
    // `not_found` is answered by the read.
    return this.get(userId, id, now);
  }

  /** The member opened the discount at the counter. */
  async discountShown(
    userId: string,
    id: number,
    now = new Date(),
  ): Promise<void> {
    const place = await this.get(userId, id, now);
    if (!isDiscountOpen(place, now)) {
      throw conflict(
        'discount_not_open',
        'The discount works only on the day of the agreed meeting',
      );
    }
    await this.repository.recordDiscountShown(place, userId);
  }
}
