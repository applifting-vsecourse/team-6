import type { Place } from '@/modules/venue/domain/place';
import type { Venue } from '@/modules/venue/domain/venue';
import type { PlaceRepository } from '@/modules/venue/repositories/place.repository';
import { Logger } from '@nestjs/common';
import { PlaceService } from './place.service';

const now = new Date('2026-12-20T12:00:00Z');
const meeting = {
  pollId: 7,
  startsAt: new Date('2026-12-23T18:00:00Z'),
  isFirst: true,
};
const venue: Venue = {
  id: 'v1',
  name: 'Café Lajka',
  type: 'CAFE',
  features: null,
  openingHours: null,
  website: null,
  address: 'Sokolovská 87',
  latitude: 50.09,
  longitude: 14.45,
  nearestStop: null,
  offer: '−15 % on drinks',
  conditions: null,
  photoVersion: null,
};
const place = (over: Partial<Place> = {}): Place => ({
  id: 3,
  kvintetId: 'k1',
  pollId: 7,
  status: 'VOTING',
  startsAt: meeting.startsAt,
  createdAt: now,
  venue,
  isPartner: true,
  suggestedBy: null,
  votes: [],
  memberCount: 5,
  ...over,
});

describe('PlaceService.whereToMeet', () => {
  const repository = {
    findAccess: jest.fn(),
    findMeeting: jest.fn(),
    findCurrentPlace: jest.fn(),
    findVenue: jest.fn(),
    findHidden: jest.fn(),
    findMissingLocation: jest.fn(),
    recordSuggested: jest.fn(),
  };
  const service = new PlaceService(repository as unknown as PlaceRepository);
  const read = (): ReturnType<PlaceService['whereToMeet']> =>
    service.whereToMeet('u1', now);

  beforeEach(() => {
    jest.resetAllMocks();
    repository.findAccess.mockResolvedValue({ kvintetId: 'k1', active: true });
    repository.findMeeting.mockResolvedValue(meeting);
    repository.findCurrentPlace.mockResolvedValue(null);
    repository.findVenue.mockResolvedValue(venue);
    repository.findHidden.mockResolvedValue(null);
    repository.findMissingLocation.mockResolvedValue(null);
    repository.recordSuggested.mockResolvedValue(undefined);
  });

  it('is refused outside an active kvintet', async () => {
    repository.findAccess.mockResolvedValue({ kvintetId: 'k1', active: false });
    await expect(read()).rejects.toMatchObject({ status: 409 });
    repository.findAccess.mockResolvedValue(null);
    await expect(read()).rejects.toMatchObject({ status: 403 });
  });

  it('shows and counts the tip', async () => {
    await expect(read()).resolves.toMatchObject({ venue, place: null });
    expect(repository.recordSuggested).toHaveBeenCalledWith('k1', 7, 'v1');
  });

  it('shows the tip even when counting it fails', async () => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation();
    repository.recordSuggested.mockRejectedValue(new Error('down'));
    await expect(read()).resolves.toMatchObject({ venue });
  });

  it('puts a card in the chat before the tip', async () => {
    const current = place();
    repository.findCurrentPlace.mockResolvedValue(current);
    await expect(read()).resolves.toMatchObject({
      venue: null,
      place: current,
    });
    expect(repository.recordSuggested).not.toHaveBeenCalled();
  });

  it('goes back to the tip when the suggested venue is no longer a partner', async () => {
    repository.findCurrentPlace.mockResolvedValue(place({ isPartner: false }));
    await expect(read()).resolves.toMatchObject({ venue, place: null });
  });

  it('keeps the tip at hand after a declined card, without counting it', async () => {
    const declined = place({ status: 'DECLINED' });
    repository.findCurrentPlace.mockResolvedValue(declined);
    await expect(read()).resolves.toMatchObject({ venue, place: declined });
    expect(repository.recordSuggested).not.toHaveBeenCalled();
  });

  it('asks for a missing location only when the group has not hidden the tip', async () => {
    repository.findVenue.mockResolvedValue(null);
    repository.findMissingLocation.mockResolvedValue('me');
    await expect(read()).resolves.toMatchObject({ missingLocation: 'me' });

    repository.findHidden.mockResolvedValue({ name: 'Petr' });
    await expect(read()).resolves.toMatchObject({ missingLocation: null });
  });
});
