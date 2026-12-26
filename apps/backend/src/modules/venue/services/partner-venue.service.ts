import {
  PHOTO_MIN_HEIGHT,
  PHOTO_MIN_WIDTH,
  readImage,
} from '@/modules/venue/domain/image';
import {
  NO_NUMBERS,
  PartnerVenue,
  pragueDay,
  pragueMonthStart,
  VenueInput,
  VenueNumbers,
  VenueStatus,
  venueStatus,
} from '@/modules/venue/domain/venue';
import { PartnerVenueRepository } from '@/modules/venue/repositories/partner-venue.repository';
import { ValidationFailedException } from '@/shared/errors/validation.pipe';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

export type VenueWithStatus = PartnerVenue & { status: VenueStatus };

export type VenueOverview = {
  /** `numbers` count from the start, so a paused or ended venue keeps its own. */
  venues: (VenueWithStatus & { numbers: VenueNumbers })[];
  summary: {
    active: number;
    paused: number;
    ended: number;
    suggestedThisMonth: number;
    kvintetsThisMonth: number;
    chosenThisMonth: number;
    /** CZK a month from the active partners. */
    monthlyIncome: number;
  };
};

export type VenueDetail = VenueWithStatus & {
  /** The current month, `YYYY-MM`, and what the partner is told about it. */
  month: string;
  monthNumbers: VenueNumbers;
};

const notFound = (): NotFoundException =>
  new NotFoundException({ code: 'venue_not_found', message: 'No such venue' });

@Injectable()
export class PartnerVenueService {
  constructor(private readonly repository: PartnerVenueRepository) {}

  async overview(now = new Date()): Promise<VenueOverview> {
    const monthStart = pragueMonthStart(now);
    const [venues, totals, month, kvintetsThisMonth] = await Promise.all([
      this.repository.list(),
      this.repository.numbers(),
      this.repository.numbers(monthStart),
      this.repository.kvintetsReached(monthStart),
    ]);
    const rows = venues.map((venue) => ({
      ...venue,
      status: venueStatus(venue, now),
      numbers: totals.get(venue.id) ?? NO_NUMBERS,
    }));
    const count = (status: VenueStatus): number =>
      rows.filter((row) => row.status === status).length;
    const thisMonth = (field: keyof VenueNumbers): number =>
      [...month.values()].reduce((sum, numbers) => sum + numbers[field], 0);

    return {
      venues: rows,
      summary: {
        active: count('ACTIVE'),
        paused: count('PAUSED'),
        ended: count('ENDED'),
        suggestedThisMonth: thisMonth('suggested'),
        kvintetsThisMonth,
        chosenThisMonth: thisMonth('chosen'),
        monthlyIncome: rows
          .filter((row) => row.status === 'ACTIVE')
          .reduce((sum, row) => sum + (row.monthlyFee ?? 0), 0),
      },
    };
  }

  async get(id: string, now = new Date()): Promise<VenueDetail> {
    const venue = await this.repository.find(id);
    if (!venue) throw notFound();
    const month = await this.repository.numbers(pragueMonthStart(now));
    return {
      ...venue,
      status: venueStatus(venue, now),
      month: pragueDay(now).slice(0, 7),
      monthNumbers: month.get(id) ?? NO_NUMBERS,
    };
  }

  async create(input: VenueInput): Promise<VenueDetail> {
    this.checkDates(input);
    const { id } = await this.repository.create(input);
    return this.get(id);
  }

  async update(id: string, input: VenueInput): Promise<VenueDetail> {
    this.checkDates(input);
    if (!(await this.repository.update(id, input))) throw notFound();
    return this.get(id);
  }

  async setPaused(id: string, paused: boolean): Promise<void> {
    if (!(await this.repository.setPaused(id, paused))) throw notFound();
  }

  async end(id: string, now = new Date()): Promise<void> {
    await this.get(id, now);
    await this.repository.end(id, now);
  }

  async savePhoto(
    id: string,
    data: Buffer | undefined,
    now = new Date(),
  ): Promise<void> {
    await this.get(id, now);
    const image = data && readImage(data);
    if (!image) {
      throw new BadRequestException({
        code: 'venue_photo_type',
        message: 'The photo must be a JPG or PNG file',
      });
    }
    if (image.width < PHOTO_MIN_WIDTH || image.height < PHOTO_MIN_HEIGHT) {
      throw new BadRequestException({
        code: 'venue_photo_small',
        message: `The photo must be at least ${PHOTO_MIN_WIDTH} x ${PHOTO_MIN_HEIGHT} px`,
      });
    }
    await this.repository.savePhoto(id, image.mimeType, data, now);
  }

  async deletePhoto(id: string): Promise<void> {
    await this.get(id);
    await this.repository.deletePhoto(id);
  }

  async getPhoto(id: string): Promise<{ mimeType: string; data: Uint8Array }> {
    const photo = await this.repository.findPhoto(id);
    if (!photo) throw notFound();
    return photo;
  }

  private checkDates({ partnerFrom, partnerUntil }: VenueInput): void {
    if (partnerFrom && partnerUntil && partnerUntil < partnerFrom) {
      throw new ValidationFailedException([
        { field: 'partnerUntil', code: 'untilBeforeFrom' },
      ]);
    }
  }
}
