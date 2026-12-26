import { PrismaService } from '@/core/prisma/prisma.service';
import type { Prisma } from '@/generated/prisma/client';
import {
  NO_NUMBERS,
  PartnerVenue,
  VenueInput,
  VenueNumbers,
} from '@/modules/venue/domain/venue';
import { Injectable } from '@nestjs/common';
import { toPartnership, toVenue, venueSelect } from './venue-row';

const adminSelect = {
  ...venueSelect,
  monthlyFee: true,
  contactName: true,
  contactEmail: true,
  contactPhone: true,
  note: true,
} as const satisfies Prisma.PartnerVenueSelect;

type AdminRow = Prisma.PartnerVenueGetPayload<{ select: typeof adminSelect }>;

const toPartnerVenue = (row: AdminRow): PartnerVenue => ({
  ...toVenue(row),
  ...toPartnership(row),
  monthlyFee: row.monthlyFee,
  contactName: row.contactName,
  contactEmail: row.contactEmail,
  contactPhone: row.contactPhone,
  note: row.note,
});

const toData = (input: VenueInput): Prisma.PartnerVenueCreateInput => ({
  ...input,
  partnerFrom: input.partnerFrom ? new Date(input.partnerFrom) : null,
  partnerUntil: input.partnerUntil ? new Date(input.partnerUntil) : null,
});

/** The admin's side of partner venues: the only place that reads the partnership columns. */
@Injectable()
export class PartnerVenueRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(): Promise<PartnerVenue[]> {
    const rows = await this.prisma.partnerVenue.findMany({
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      select: adminSelect,
    });
    return rows.map(toPartnerVenue);
  }

  async find(id: string): Promise<PartnerVenue | null> {
    const row = await this.prisma.partnerVenue.findUnique({
      where: { id },
      select: adminSelect,
    });
    return row && toPartnerVenue(row);
  }

  async create(input: VenueInput): Promise<PartnerVenue> {
    return toPartnerVenue(
      await this.prisma.partnerVenue.create({
        data: toData(input),
        select: adminSelect,
      }),
    );
  }

  /** Saving an ended venue renews it, unless its last day has passed. False when there is none. */
  async update(id: string, input: VenueInput): Promise<boolean> {
    const { count } = await this.prisma.partnerVenue.updateMany({
      where: { id },
      data: { ...toData(input), endedAt: null },
    });
    return count > 0;
  }

  async setPaused(id: string, paused: boolean): Promise<boolean> {
    const { count } = await this.prisma.partnerVenue.updateMany({
      where: { id },
      data: { paused },
    });
    return count > 0;
  }

  /** Keeps the first end date when repeated. */
  async end(id: string, now: Date): Promise<void> {
    await this.prisma.partnerVenue.updateMany({
      where: { id, endedAt: null },
      data: { endedAt: now },
    });
  }

  /** Counts per venue, since the start or since `since`. */
  async numbers(since?: Date): Promise<Map<string, VenueNumbers>> {
    const rows = await this.prisma.venueEvent.groupBy({
      by: ['venueId', 'kind'],
      where: since ? { createdAt: { gte: since } } : {},
      _count: true,
    });
    const field = {
      SUGGESTED: 'suggested',
      CHOSEN: 'chosen',
      DISCOUNT_SHOWN: 'discountsShown',
    } as const;
    const result = new Map<string, VenueNumbers>();
    for (const { venueId, kind, _count } of rows) {
      result.set(venueId, {
        ...(result.get(venueId) ?? NO_NUMBERS),
        [field[kind]]: _count,
      });
    }
    return result;
  }

  /** How many different kvintets saw any venue. */
  async kvintetsReached(since: Date): Promise<number> {
    const rows = await this.prisma.venueEvent.findMany({
      where: { kind: 'SUGGESTED', createdAt: { gte: since } },
      distinct: ['kvintetId'],
      select: { kvintetId: true },
    });
    return rows.length;
  }

  async savePhoto(
    venueId: string,
    mimeType: string,
    data: Buffer,
    now: Date,
  ): Promise<void> {
    const photo = { mimeType, data: new Uint8Array(data), updatedAt: now };
    await this.prisma.partnerVenuePhoto.upsert({
      where: { venueId },
      create: { venueId, ...photo },
      update: photo,
    });
  }

  async deletePhoto(venueId: string): Promise<void> {
    await this.prisma.partnerVenuePhoto.deleteMany({ where: { venueId } });
  }

  async findPhoto(
    venueId: string,
  ): Promise<{ mimeType: string; data: Uint8Array } | null> {
    return this.prisma.partnerVenuePhoto.findUnique({
      where: { venueId },
      select: { mimeType: true, data: true },
    });
  }
}
