import type { PartnerVenueRepository } from '@/modules/venue/repositories/partner-venue.repository';
import { PartnerVenueService } from './partner-venue.service';

const now = new Date('2026-12-20T12:00:00Z');
const venue = (id: string, over: object = {}): object => ({
  id,
  monthlyFee: 1500,
  partnerFrom: null,
  partnerUntil: null,
  paused: false,
  endedAt: null,
  ...over,
});

describe('PartnerVenueService', () => {
  const repository = {
    list: jest.fn(),
    find: jest.fn(),
    numbers: jest.fn(),
    kvintetsReached: jest.fn(),
    savePhoto: jest.fn(),
    deletePhoto: jest.fn(),
  };
  const service = new PartnerVenueService(
    repository as unknown as PartnerVenueRepository,
  );

  beforeEach(() => {
    jest.resetAllMocks();
    repository.numbers.mockResolvedValue(new Map());
  });

  it('sums the fees of active partners only', async () => {
    repository.list.mockResolvedValue([
      venue('a'),
      venue('b', { monthlyFee: null }),
      venue('c', { paused: true }),
      venue('d', { endedAt: now }),
    ]);
    repository.kvintetsReached.mockResolvedValue(4);
    const numbers = { suggested: 5, chosen: 2, discountsShown: 1 };
    repository.numbers.mockResolvedValue(
      new Map([
        ['a', numbers],
        ['d', numbers],
      ]),
    );

    const { venues, summary } = await service.overview(now);

    expect(summary).toEqual({
      active: 2,
      paused: 1,
      ended: 1,
      suggestedThisMonth: 10,
      kvintetsThisMonth: 4,
      chosenThisMonth: 4,
      monthlyIncome: 1500,
    });
    expect(venues[1].numbers.suggested).toBe(0);
  });

  it('refuses a photo request without a file', async () => {
    repository.find.mockResolvedValue(venue('a'));
    await expect(service.savePhoto('a', undefined, now)).rejects.toMatchObject({
      response: { code: 'venue_photo_type' },
    });
    expect(repository.savePhoto).not.toHaveBeenCalled();
  });

  it('does not remove the photo of an unknown venue', async () => {
    repository.find.mockResolvedValue(null);
    await expect(service.deletePhoto('x')).rejects.toMatchObject({
      status: 404,
    });
    expect(repository.deletePhoto).not.toHaveBeenCalled();
  });
});
